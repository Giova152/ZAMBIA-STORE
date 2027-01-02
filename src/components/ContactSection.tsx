"use client";

import React, { useState } from "react";
import { CheckCircle2, Instagram, Loader2, Mail, MessageCircle, Phone, Send } from "lucide-react";
import { useStore } from "@/context/StoreContext";

export function ContactSection() {
  const { locale, settings } = useStore();
  const isFr = locale === "fr";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [ticketRef, setTicketRef] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const supportEmail = settings.supportEmail || "support@zambiastore.africa";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const fullMessage = phone.trim()
        ? `Téléphone : ${phone.trim()}\n\n${message.trim()}`
        : message.trim();

      const res = await fetch("/api/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requesterName: name.trim(),
          requesterEmail: email.trim(),
          reason: "autre",
          subject: subject.trim() || (isFr ? "Demande de contact" : "Contact inquiry"),
          message: fullMessage,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(
          data?.error ||
            (isFr
              ? "Vérifiez vos informations (message min. 10 caractères)."
              : "Please check your details (message min. 10 characters).")
        );
        return;
      }

      setTicketRef(data?.ticket?.ticketNumber || "ZMB-SAV");
      setName("");
      setEmail("");
      setPhone("");
      setSubject("");
      setMessage("");
    } catch {
      setError(
        isFr
          ? "Erreur réseau. Veuillez réessayer."
          : "Network error. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="bg-[#FDF3EC] py-16">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:items-center">
        {/* Left info */}
        <div className="lg:col-span-5">
          <span className="inline-flex items-center gap-2 rounded-full bg-[#FDECE6] px-3.5 py-1.5 text-xs font-semibold text-copper-700">
            <span className="h-1.5 w-1.5 rounded-full bg-copper-600" />
            Contact
          </span>
          <h2 className="mt-4 font-display text-3xl font-bold tracking-tight text-zinc-950 sm:text-4xl">
            {isFr ? (
              <>
                Écrivez-<span className="text-copper-600">nous</span>
              </>
            ) : (
              <>
                Write to <span className="text-copper-600">us</span>
              </>
            )}
          </h2>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-zinc-600">
            {isFr
              ? "Une question sur nos coupes, une taille ou une commande ? Notre atelier vous lit avec attention."
              : "A question about our cuts, sizing, or your order? Our studio reads every message with care."}
          </p>

          <div className="mt-7 space-y-3.5">
            <a
              href={`mailto:${supportEmail}`}
              className="flex items-center gap-3.5 text-sm font-medium text-zinc-800 transition hover:text-copper-600"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-copper-600 shadow-xs">
                <Mail className="h-4 w-4" />
              </span>
              <span>{supportEmail}</span>
            </a>

            <a
              href="tel:+2290158143978"
              className="flex items-center gap-3.5 text-sm font-medium text-zinc-800 transition hover:text-copper-600"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-copper-600 shadow-xs">
                <Phone className="h-4 w-4" />
              </span>
              <span>+229 01 58 14 39 78</span>
            </a>
          </div>

          <div className="mt-6 flex items-center gap-2.5">
            <a
              href="https://instagram.com"
              target="_blank"
              rel="noreferrer"
              aria-label="Instagram"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[#FDECE6] text-copper-600 transition hover:bg-copper-600 hover:text-white"
            >
              <Instagram className="h-4 w-4" />
            </a>
            <a
              href="https://wa.me/2290158143978"
              target="_blank"
              rel="noreferrer"
              aria-label="WhatsApp"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[#FDECE6] text-copper-600 transition hover:bg-copper-600 hover:text-white"
            >
              <MessageCircle className="h-4 w-4" />
            </a>
          </div>
        </div>

        {/* Right form card */}
        <div className="lg:col-span-7">
          <div className="rounded-3xl bg-white p-6 shadow-[0_20px_50px_-20px_rgba(45,25,15,0.12)] sm:p-8">
            {ticketRef ? (
              <div className="py-10 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emeraldBrand-50 text-emeraldBrand-600">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <h3 className="mt-4 font-display text-xl font-bold text-zinc-950">
                  {isFr ? "Message bien reçu !" : "Message received!"}
                </h3>
                <p className="mt-2 text-sm text-zinc-600">
                  {isFr
                    ? `Référence ${ticketRef} — Notre équipe vous répondra sous 24h.`
                    : `Reference ${ticketRef} — Our team will reply within 24h.`}
                </p>
                <button
                  type="button"
                  onClick={() => setTicketRef(null)}
                  className="btn-secondary mt-6 text-xs"
                >
                  {isFr ? "Envoyer un autre message" : "Send another message"}
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-zinc-800">
                      {isFr ? "Nom & prénom" : "Full name"}
                    </label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full rounded-xl bg-[#F4F5F7] px-3.5 py-2.5 text-sm text-zinc-950 outline-none ring-1 ring-transparent transition focus:bg-white focus:ring-copper-500/40"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-zinc-800">
                      Email
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full rounded-xl bg-[#F4F5F7] px-3.5 py-2.5 text-sm text-zinc-950 outline-none ring-1 ring-transparent transition focus:bg-white focus:ring-copper-500/40"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-zinc-800">
                      {isFr ? "Téléphone" : "Phone"}{" "}
                      <span className="font-normal text-zinc-400">
                        ({isFr ? "facultatif" : "optional"})
                      </span>
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full rounded-xl bg-[#F4F5F7] px-3.5 py-2.5 text-sm text-zinc-950 outline-none ring-1 ring-transparent transition focus:bg-white focus:ring-copper-500/40"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-zinc-800">
                      {isFr ? "Sujet" : "Subject"}
                    </label>
                    <input
                      type="text"
                      required
                      minLength={4}
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      className="w-full rounded-xl bg-[#F4F5F7] px-3.5 py-2.5 text-sm text-zinc-950 outline-none ring-1 ring-transparent transition focus:bg-white focus:ring-copper-500/40"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-zinc-800">
                    Message
                  </label>
                  <textarea
                    required
                    minLength={10}
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={isFr ? "Laissez-nous un message..." : "Leave us a message..."}
                    className="w-full resize-y rounded-xl bg-[#F4F5F7] px-3.5 py-3 text-sm text-zinc-950 placeholder:text-zinc-400 outline-none ring-1 ring-transparent transition focus:bg-white focus:ring-copper-500/40"
                  />
                </div>

                {error && (
                  <p className="text-xs font-semibold text-red-600">{error}</p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                  <p className="max-w-xs text-[11px] leading-relaxed text-zinc-500">
                    {isFr
                      ? "Vos informations servent uniquement à vous répondre."
                      : "Your details are only used to reply to you."}
                  </p>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-2 rounded-full bg-copper-600 px-6 py-3 text-xs font-semibold text-white shadow-[0_10px_24px_-8px_rgba(181,98,53,0.6)] transition hover:bg-copper-700 disabled:opacity-60"
                  >
                    {submitting ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Send className="h-3.5 w-3.5" />
                    )}
                    {isFr ? "Envoyer le message" : "Send message"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
