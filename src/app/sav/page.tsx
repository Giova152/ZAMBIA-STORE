"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  HelpCircle,
  Loader2,
  MessageSquare,
  Paperclip,
  RefreshCw,
  Search,
  Send,
  Upload,
  X,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { formatDate, getTicketStatusLabel } from "@/lib/format";
import { useCurrentYear } from "@/lib/year";
import { SupportTicket, TicketAttachment } from "@/types/store";

const ALLOWED_MIME = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
const MAX_BYTES = 2 * 1024 * 1024;

export default function SavPage() {
  const { locale, currentUser } = useStore();
  const year = useCurrentYear();

  const [requesterName, setRequesterName] = useState(currentUser?.fullName || "");
  const [requesterEmail, setRequesterEmail] = useState(currentUser?.email || "");
  const [orderReference, setOrderReference] = useState("");
  const [reason, setReason] = useState<SupportTicket["reason"]>("taille_echange");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [attachments, setAttachments] = useState<TicketAttachment[]>([]);
  const [fileError, setFileError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [createdTicket, setCreatedTicket] = useState<SupportTicket | null>(null);

  // Ticket lookup (numéro + e-mail requis pour protéger la confidentialité)
  const [lookupInput, setLookupInput] = useState("");
  const [lookupEmail, setLookupEmail] = useState(currentUser?.email || "");
  const [foundTicket, setFoundTicket] = useState<SupportTicket | null>(null);
  const [lookupError, setLookupError] = useState("");

  // Réponse client sur un ticket existant
  const [replyBody, setReplyBody] = useState("");
  const [replySending, setReplySending] = useState(false);
  const [replyFeedback, setReplyFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);
  const [refreshingTicket, setRefreshingTicket] = useState(false);

  const needsOrderRef = ["taille_echange", "livraison", "qualite_produit"].includes(reason);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFileError("");
    const files = Array.from(e.target.files || []).slice(0, 3);
    const valid: TicketAttachment[] = [];
    for (const f of files) {
      if (!ALLOWED_MIME.includes(f.type)) {
        setFileError("Format non autorisé. Formats acceptés : JPG, PNG, WEBP, PDF.");
        return;
      }
      if (f.size > MAX_BYTES) {
        setFileError(`Le fichier "${f.name}" dépasse la limite de 2 Mo.`);
        return;
      }
      valid.push({ name: f.name, sizeBytes: f.size, mimeType: f.type });
    }
    setAttachments(valid);
  };

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: currentUser?.id,
          requesterName: requesterName.trim(),
          requesterEmail: requesterEmail.trim(),
          orderReference: orderReference.trim() || undefined,
          reason,
          subject: subject.trim(),
          message: message.trim(),
          attachments: attachments.length > 0 ? attachments : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || "Erreur lors de l'envoi.");
      } else {
        setCreatedTicket(data.ticket);
        setFoundTicket(data.ticket);
        setSubject("");
        setMessage("");
        setAttachments([]);
      }
    } catch {
      setFormError("Erreur réseau.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLookupError("");
    setReplyFeedback(null);
    setReplyBody("");
    const ticketNumber = lookupInput.trim();
    const email = lookupEmail.trim();
    if (!ticketNumber || !email) {
      setLookupError(
        "Indiquez le numéro de ticket et l'e-mail utilisé lors de la demande."
      );
      return;
    }
    const url = `/api/tickets?ticketNumber=${encodeURIComponent(
      ticketNumber
    )}&email=${encodeURIComponent(email)}`;
    const res = await fetch(url);
    const data = await res.json();
    if (!res.ok || !data.ticket) {
      setFoundTicket(null);
      setLookupError(data.error || "Ticket introuvable.");
    } else {
      setFoundTicket(data.ticket);
    }
  };

  const handleRefreshTicket = async () => {
    if (!foundTicket) return;
    setRefreshingTicket(true);
    try {
      const res = await fetch(
        `/api/tickets?ticketNumber=${encodeURIComponent(
          foundTicket.ticketNumber
        )}&email=${encodeURIComponent(foundTicket.requesterEmail)}`,
        { cache: "no-store" }
      );
      const data = await res.json();
      if (res.ok && data.ticket) {
        setFoundTicket(data.ticket);
      }
    } catch {
      // Ignorer
    } finally {
      setRefreshingTicket(false);
    }
  };

  const handleCustomerReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!foundTicket) return;
    const body = replyBody.trim();
    if (body.length < 2) {
      setReplyFeedback({ type: "err", text: "Veuillez saisir un message." });
      return;
    }
    setReplySending(true);
    setReplyFeedback(null);
    try {
      const res = await fetch("/api/tickets/reply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ticketNumber: foundTicket.ticketNumber,
          email: foundTicket.requesterEmail,
          message: body,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setFoundTicket(data.ticket);
        setReplyBody("");
        setReplyFeedback({
          type: "ok",
          text: "Votre réponse a bien été envoyée à l'équipe SAV.",
        });
      } else {
        setReplyFeedback({
          type: "err",
          text: data.error || "Impossible d'envoyer votre réponse.",
        });
      }
    } catch {
      setReplyFeedback({ type: "err", text: "Erreur réseau." });
    } finally {
      setReplySending(false);
    }
  };

  const faqs = [
    {
      q: locale === "fr" ? "Comment choisir ma taille Oversize ?" : "How do I choose my Oversize size?",
      a:
        locale === "fr"
          ? "Nos coupes Oversize sont déjà patronnées avec épaules tombantes. Prenez votre taille habituelle pour un tombé structuré, ou une taille en dessous pour un rendu plus ajusté."
          : "Our Oversize tees are patterned with dropped shoulders. Take your regular size for a structured drape, or size down once for a closer fit.",
    },
    {
      q: locale === "fr" ? "Quels moyens de paiement acceptez-vous ?" : "Which payment methods do you accept?",
      a:
        locale === "fr"
          ? "Nous acceptons les cartes Visa et Mastercard, Mobile Money (MTN MoMo, Moov Money, Orange Money, Mixx by Yas, Free Money, Celtiis Cash selon le pays) ainsi que le virement bancaire. Toutes les transactions sont chiffrées SSL et aucune donnée de carte n'est stockée."
          : "We accept Visa, Mastercard, Mobile Money (MTN MoMo, Moov Money, Orange Money, Mixx by Yas, Free Money, Celtiis Cash depending on country), and bank transfer. All payments are SSL encrypted and no card data is ever stored.",
    },
    {
      q: locale === "fr" ? "Quels sont les délais de retour et d'échange ?" : "What is the return & exchange window?",
      a:
        locale === "fr"
          ? "Vous bénéficiez d'une garantie 30 jours satisfait ou remboursé (échange ou remboursement) sur les articles non personnalisés. Les pièces floquées sur mesure sont couvertes en cas de défaut qualité."
          : "Non-customized items benefit from a 30-day satisfaction or money-back guarantee. Custom-printed pieces are covered in case of quality defects.",
    },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-sand-200 pb-6">
        <div>
          <h1 className="font-display text-3xl font-bold text-obsidian-900 sm:text-4xl">
            {locale === "fr" ? "SAV, Contact & FAQ" : "Support, Contact & FAQ"}
          </h1>
          <p className="mt-1.5 text-sm text-obsidian-700/75">
            {locale === "fr"
              ? "Ouvrez un ticket SAV, suivez l'historique de vos échanges ou consultez le suivi d'une commande."
              : "Open a support ticket, view conversation history, or track an existing order."}
          </p>
        </div>
        <Link href="/suivi" className="btn-secondary text-xs">
          {locale === "fr" ? "Suivre une commande" : "Track an order"}
        </Link>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        {/* New SAV Ticket Form */}
        <section className="card-surface p-6 lg:col-span-7">
          <h2 className="font-display text-xl font-bold text-obsidian-900">
            {locale === "fr" ? "Ouvrir une demande SAV" : "Open a Support Ticket"}
          </h2>

          {createdTicket && (
            <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-emeraldBrand-700/30 bg-emeraldBrand-100 p-4 text-xs text-emeraldBrand-800">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="font-bold">
                  Ticket {createdTicket.ticketNumber} créé avec succès !
                </p>
                <p className="mt-0.5">
                  Votre demande est visible immédiatement dans le back-office SAV et ci-contre.
                </p>
              </div>
            </div>
          )}

          {formError && (
            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
              {formError}
            </div>
          )}

          <form onSubmit={handleCreateTicket} className="mt-5 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-xs font-semibold text-obsidian-800">
                  {locale === "fr" ? "Votre nom *" : "Your name *"}
                </label>
                <input
                  required
                  type="text"
                  value={requesterName}
                  onChange={(e) => setRequesterName(e.target.value)}
                  className="input-field mt-1"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-obsidian-800">E-mail *</label>
                <input
                  required
                  type="email"
                  value={requesterEmail}
                  onChange={(e) => setRequesterEmail(e.target.value)}
                  className="input-field mt-1"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-xs font-semibold text-obsidian-800">
                  {locale === "fr" ? "Motif *" : "Reason *"}
                </label>
                <select
                  value={reason}
                  onChange={(e) => setReason(e.target.value as SupportTicket["reason"])}
                  className="input-field mt-1"
                >
                  <option value="taille_echange">Échange / Taille (réf. requise)</option>
                  <option value="livraison">Livraison / Colis (réf. requise)</option>
                  <option value="qualite_produit">Qualité produit (réf. requise)</option>
                  <option value="personnalisation">Question personnalisation (réf. facultative)</option>
                  <option value="autre">Autre demande (réf. facultative)</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-obsidian-800">
                  {locale === "fr" ? "Référence commande" : "Order reference"}{" "}
                  {needsOrderRef ? "*" : "(optionnel)"}
                </label>
                <input
                  required={needsOrderRef}
                  type="text"
                  value={orderReference}
                  onChange={(e) => setOrderReference(e.target.value)}
                  placeholder={`ZMB-${year}-1042`}
                  className="input-field mt-1"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-obsidian-800">
                {locale === "fr" ? "Sujet *" : "Subject *"}
              </label>
              <input
                required
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Ex : Demande d'échange de taille M vers L"
                className="input-field mt-1"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-obsidian-800">
                {locale === "fr" ? "Description détaillée *" : "Detailed description *"}
              </label>
              <textarea
                required
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Décrivez votre demande..."
                className="input-field mt-1"
              />
            </div>

            <div>
              <p className="flex items-center gap-1.5 text-xs font-semibold text-obsidian-800">
                <Paperclip className="h-3.5 w-3.5 text-copper-600" />
                {locale === "fr"
                  ? "Pièces jointes (facultatif)"
                  : "Attachments (optional)"}
              </p>

              <label className="mt-2 flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-dashed border-zinc-300 bg-zinc-50/70 px-4 py-3 transition hover:border-zinc-950 hover:bg-white">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white border border-zinc-200 text-zinc-700">
                    <Upload className="h-4 w-4" />
                  </span>
                  <div className="text-left">
                    <p className="text-xs font-bold text-zinc-900">
                      {locale === "fr"
                        ? "Ajouter une photo ou un PDF"
                        : "Add a photo or PDF"}
                    </p>
                    <p className="text-[11px] text-zinc-500">
                      {locale === "fr"
                        ? "JPG, PNG, WEBP, PDF · max 3 fichiers (2 Mo)"
                        : "JPG, PNG, WEBP, PDF · max 3 files (2 MB)"}
                    </p>
                  </div>
                </div>
                <span className="shrink-0 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-[11px] font-bold text-zinc-800">
                  {locale === "fr" ? "Parcourir" : "Browse"}
                </span>
                <input
                  type="file"
                  multiple
                  accept=".jpg,.jpeg,.png,.webp,.pdf"
                  onChange={handleFileChange}
                  className="sr-only"
                />
              </label>

              {fileError && <p className="mt-1.5 text-xs font-medium text-red-600">{fileError}</p>}

              {attachments.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {attachments.map((a, idx) => (
                    <span
                      key={`${a.name}-${idx}`}
                      className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-3 py-1 text-xs font-medium text-zinc-800"
                    >
                      <Paperclip className="h-3 w-3 text-zinc-400" />
                      <span className="max-w-[180px] truncate">{a.name}</span>
                      <span className="text-[10px] text-zinc-400">
                        ({Math.max(1, Math.round(a.sizeBytes / 1024))} Ko)
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setAttachments((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="ml-0.5 rounded-full p-0.5 text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-900"
                        aria-label="Retirer le fichier"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <button type="submit" disabled={submitting} className="btn-primary w-full sm:w-auto">
              {submitting ? "..." : locale === "fr" ? "Envoyer la demande SAV" : "Submit ticket"}
            </button>
          </form>
        </section>

        {/* Right: Ticket lookup + FAQ */}
        <div className="space-y-6 lg:col-span-5">
          <section className="card-surface p-6">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-obsidian-900">
              <MessageSquare className="h-4 w-4 text-copper-600" />
              {locale === "fr" ? "Suivre un ticket SAV" : "Track a Support Ticket"}
            </h2>
            <form onSubmit={handleLookup} className="mt-3 space-y-2">
              <input
                type="text"
                value={lookupInput}
                onChange={(e) => setLookupInput(e.target.value)}
                placeholder={
                  locale === "fr"
                    ? `Numéro de ticket (ex. SAV-${year}-001)`
                    : `Ticket number (e.g. SAV-${year}-001)`
                }
                className="input-field text-xs"
              />
              <div className="flex gap-2">
                <input
                  type="email"
                  value={lookupEmail}
                  onChange={(e) => setLookupEmail(e.target.value)}
                  placeholder={locale === "fr" ? "E-mail de la demande" : "Request email address"}
                  className="input-field text-xs"
                />
                <button type="submit" className="btn-secondary px-4 py-2 text-xs">
                  <Search className="h-3.5 w-3.5" />
                </button>
              </div>
            </form>
            {lookupError && <p className="mt-2 text-xs text-red-600">{lookupError}</p>}

            {foundTicket && (
              <div className="mt-4 rounded-xl border border-sand-200 bg-sand-50 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-obsidian-900">
                    {foundTicket.ticketNumber}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleRefreshTicket}
                      disabled={refreshingTicket}
                      title="Actualiser la conversation"
                      aria-label="Actualiser la conversation"
                      className="rounded-lg border border-sand-200 bg-white p-1 text-obsidian-700 transition hover:bg-sand-100 disabled:opacity-50"
                    >
                      <RefreshCw
                        className={`h-3 w-3 ${refreshingTicket ? "animate-spin" : ""}`}
                      />
                    </button>
                    <span className="rounded-full bg-copper-100 px-2.5 py-0.5 text-[11px] font-semibold text-copper-700">
                      {getTicketStatusLabel(foundTicket.status, locale)}
                    </span>
                  </div>
                </div>
                <p className="mt-1 text-sm font-semibold text-obsidian-900">
                  {foundTicket.subject}
                </p>
                <div className="mt-3 space-y-2.5">
                  {foundTicket.messages.map((m) => (
                    <div
                      key={m.id}
                      className={`rounded-xl p-3 text-xs ${
                        m.senderRole === "admin"
                          ? "bg-emeraldBrand-100/70 text-emeraldBrand-800"
                          : "bg-white text-obsidian-800"
                      }`}
                    >
                      <p className="font-semibold">
                        {m.senderName} •{" "}
                        <span className="font-normal opacity-70">
                          {formatDate(m.createdAt, locale)}
                        </span>
                      </p>
                      <p className="mt-1 leading-relaxed">{m.body}</p>
                    </div>
                  ))}
                </div>

                <form
                  onSubmit={handleCustomerReply}
                  className="mt-4 border-t border-sand-200 pt-3"
                >
                  <label
                    htmlFor={`customer-reply-${foundTicket.id}`}
                    className="text-xs font-semibold text-obsidian-800"
                  >
                    {locale === "fr"
                      ? "Répondre à l'équipe SAV"
                      : "Reply to the support team"}
                  </label>
                  <textarea
                    id={`customer-reply-${foundTicket.id}`}
                    rows={3}
                    minLength={2}
                    maxLength={2000}
                    value={replyBody}
                    onChange={(e) => setReplyBody(e.target.value)}
                    disabled={replySending}
                    placeholder={
                      locale === "fr"
                        ? "Écrire votre message…"
                        : "Write your message…"
                    }
                    className="input-field mt-1.5 text-xs disabled:opacity-60"
                  />
                  {replyFeedback && (
                    <p
                      className={`mt-2 rounded-lg px-3 py-2 text-xs font-medium ${
                        replyFeedback.type === "ok"
                          ? "bg-emeraldBrand-100 text-emeraldBrand-800"
                          : "bg-red-50 text-red-700"
                      }`}
                    >
                      {replyFeedback.text}
                    </p>
                  )}
                  <button
                    type="submit"
                    disabled={replySending || replyBody.trim().length < 2}
                    className="btn-primary mt-2.5 w-full py-2 text-xs disabled:opacity-50 sm:w-auto"
                  >
                    {replySending ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Send className="h-3.5 w-3.5" />
                    )}
                    {replySending
                      ? locale === "fr"
                        ? "Envoi…"
                        : "Sending…"
                      : locale === "fr"
                      ? "Envoyer ma réponse"
                      : "Send my reply"}
                  </button>
                </form>
              </div>
            )}
          </section>

          <section className="card-surface p-6">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-obsidian-900">
              <HelpCircle className="h-4 w-4 text-copper-600" />
              FAQ
            </h2>
            <div className="mt-4 divide-y divide-sand-200">
              {faqs.map((f, i) => (
                <details key={i} className="py-3" open={i === 0}>
                  <summary className="cursor-pointer text-sm font-semibold text-obsidian-900">
                    {f.q}
                  </summary>
                  <p className="mt-1.5 text-xs leading-relaxed text-obsidian-700/80">{f.a}</p>
                </details>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
