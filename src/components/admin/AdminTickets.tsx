"use client";

import React, { useCallback, useEffect, useState } from "react";
import { MessageSquare, Search, Send, X, Loader2, RefreshCw } from "lucide-react";
import { useAdminUI } from "@/components/admin/AdminUIProvider";

interface TicketMessageRow {
  id: string;
  senderRole: "client" | "admin";
  senderName: string;
  body: string;
  createdAt: string;
}

interface TicketRow {
  id: string;
  number: string;
  customerName: string;
  customerEmail: string;
  subject: string;
  status: string;
  createdAt: string;
  orderReference?: string;
  messageCount: number;
  messages: TicketMessageRow[];
}

const STATUS_OPTIONS = [
  { id: "nouveau", label: "Nouveau", color: "text-zinc-700 bg-zinc-100" },
  { id: "en_cours", label: "En cours", color: "text-copper-700 bg-copper-100" },
  { id: "reponse_envoyee", label: "Réponse envoyée", color: "text-emerald-700 bg-emerald-100" },
  { id: "cloture", label: "Clôturé", color: "text-zinc-500 bg-zinc-100" },
];

export function AdminTickets() {
  const { toast } = useAdminUI();
  const [tickets, setTickets] = useState<TicketRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [replyBody, setReplyBody] = useState("");
  const [sending, setSending] = useState(false);
  const [statusBusyId, setStatusBusyId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const fetchTickets = useCallback(async (showLoader = true) => {
    if (showLoader) setLoading(true);
    try {
      const res = await fetch("/api/admin", { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        setTickets(
          (json.tickets || []).map((t: any) => ({
            id: String(t.id || ""),
            number: String(t.ticketNumber || t.number || "SAV"),
            customerName: String(t.requesterName || t.customerName || "Client"),
            customerEmail: String(t.requesterEmail || t.customerEmail || ""),
            subject: String(t.subject || ""),
            status: String(t.status || "nouveau"),
            createdAt: String(t.createdAt || ""),
            orderReference: t.orderReference ? String(t.orderReference) : undefined,
            messageCount: Array.isArray(t.messages) ? t.messages.length : 0,
            messages: Array.isArray(t.messages)
              ? t.messages.map((m: any) => ({
                  id: String(m.id || ""),
                  senderRole: m.senderRole === "admin" ? "admin" : "client",
                  senderName: String(m.senderName || (m.senderRole === "admin" ? "Équipe SAV" : "Client")),
                  body: String(m.body || ""),
                  createdAt: String(m.createdAt || ""),
                }))
              : [],
          }))
        );
      }
    } catch {
      // Ignorer
    } finally {
      if (showLoader) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTickets();
    // Rafraîchit silencieusement la liste pour voir arriver les réponses clients
    const interval = setInterval(() => {
      fetchTickets(false);
    }, 15000);
    return () => clearInterval(interval);
  }, [fetchTickets]);

  const handleManualRefresh = async () => {
    setRefreshing(true);
    await fetchTickets(false);
    setRefreshing(false);
  };

  const filtered = tickets.filter((t) => {
    const q = query.toLowerCase();
    const matchQuery =
      t.number.toLowerCase().includes(q) ||
      t.customerName.toLowerCase().includes(q) ||
      t.subject.toLowerCase().includes(q);
    const matchStatus = statusFilter === "all" || t.status === statusFilter;
    return matchQuery && matchStatus;
  });

  useEffect(() => {
    if (!selectedTicketId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !sending) {
        setSelectedTicketId(null);
        setReplyBody("");
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [selectedTicketId, sending]);

  const handleStatusChange = async (ticket: TicketRow, newStatus: string) => {
    setStatusBusyId(ticket.id);
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_ticket_status",
          ticketId: ticket.id,
          status: newStatus,
        }),
      });
      if (res.ok) {
        await fetchTickets();
        toast.success(`Statut du ticket ${ticket.number} mis à jour.`);
      } else {
        const json = await res.json().catch(() => ({}));
        toast.error(json.error || "Échec de la mise à jour.");
      }
    } catch {
      toast.error("Erreur réseau.");
    } finally {
      setStatusBusyId(null);
    }
  };

  const openReplyModal = async (ticket: TicketRow) => {
    setSelectedTicketId(ticket.id);
    setReplyBody("");
    await fetchTickets(false);
  };

  const closeReplyModal = () => {
    if (sending) return;
    setSelectedTicketId(null);
    setReplyBody("");
  };

  const submitReply = async () => {
    if (!selectedTicket) return;
    const body = replyBody.trim();
    if (body.length < 5) {
      toast.error("Veuillez rédiger une réponse (5 caractères minimum).");
      return;
    }
    setSending(true);
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "reply_ticket",
          ticketId: selectedTicket.id,
          status: "reponse_envoyee",
          replyBody: body,
        }),
      });
      if (res.ok) {
        const json = await res.json().catch(() => ({}));
        await fetchTickets(false);
        setSelectedTicketId(null);
        setReplyBody("");
        if (json.emailSent === false) {
          toast.success(
            `Réponse enregistrée sur le ticket ${selectedTicket.number}. E-mail non envoyé : vérifiez RESEND_API_KEY.`
          );
        } else {
          toast.success(
            `Réponse envoyée par e-mail à ${selectedTicket.customerEmail} (ticket ${selectedTicket.number}).`
          );
        }
      } else {
        const json = await res.json().catch(() => ({}));
        toast.error(json.error || "Impossible d'envoyer la réponse.");
      }
    } catch {
      toast.error("Erreur réseau.");
    } finally {
      setSending(false);
    }
  };

  const selectedTicket = selectedTicketId
    ? tickets.find((t) => t.id === selectedTicketId) || null
    : null;

  const statusConfig: Record<string, { label: string; className: string }> = {
    nouveau: { label: "Nouveau", className: "text-zinc-700 bg-zinc-100" },
    en_cours: { label: "En cours", className: "text-copper-700 bg-copper-100" },
    reponse_envoyee: { label: "Réponse envoyée", className: "text-emerald-700 bg-emerald-100" },
    cloture: { label: "Clôturé", className: "text-zinc-500 bg-zinc-100" },
    open: { label: "Nouveau", className: "text-zinc-700 bg-zinc-100" },
    in_progress: { label: "En cours", className: "text-copper-700 bg-copper-100" },
    resolved: { label: "Réponse envoyée", className: "text-emerald-700 bg-emerald-100" },
    closed: { label: "Clôturé", className: "text-zinc-500 bg-zinc-100" },
  };

  if (loading) {
    return (
      <div className="font-admin flex flex-col items-center justify-center py-20 text-center">
        <p className="text-sm text-zinc-600">Chargement des tickets SAV…</p>
      </div>
    );
  }

  return (
    <div className="font-admin space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-zinc-950">
            Gestion du SAV ({filtered.length})
          </h2>
          <p className="text-sm text-zinc-500">
            Traitez les tickets de service après-vente clients.
          </p>
        </div>
        <div className="relative flex-1 lg:w-64">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Numéro, client, sujet…"
            className="input-field pl-9"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="input-field"
          >
            <option value="all">Tous les statuts</option>
            {STATUS_OPTIONS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleManualRefresh}
            disabled={refreshing}
            title="Actualiser les tickets"
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-50 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
            Actualiser
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-left text-sm border-collapse">
          <thead>
            <tr className="border-b border-zinc-200 bg-zinc-50">
              <th className="px-4 py-3 text-[10px] font-bold uppercase text-zinc-500">
                Ticket
              </th>
              <th className="px-4 py-3 text-[10px] font-bold uppercase text-zinc-500">
                Client
              </th>
              <th className="px-4 py-3 text-[10px] font-bold uppercase text-zinc-500">
                Sujet
              </th>
              <th className="px-4 py-3 text-[10px] font-bold uppercase text-zinc-500">
                Date
              </th>
              <th className="px-4 py-3 text-[10px] font-bold uppercase text-zinc-500">
                Statut
              </th>
              <th className="px-4 py-3 text-[10px] font-bold uppercase text-zinc-500 text-right">
                Action
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-sm text-zinc-500">
                  Aucun ticket SAV pour le moment.
                </td>
              </tr>
            ) : (
              filtered.map((t) => {
                const cfg = statusConfig[t.status];
                return (
                  <tr key={t.id} className="hover:bg-zinc-50 transition">
                    <td className="px-4 py-3">
                      <p className="font-bold text-zinc-950">{t.number}</p>
                      <p className="text-[10px] text-zinc-500">
                        {t.messageCount} message(s)
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-zinc-900">{t.customerName}</p>
                      <p className="text-[10px] text-zinc-500">{t.customerEmail}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-zinc-600 truncate max-w-xs">{t.subject}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-zinc-600">{new Date(t.createdAt).toLocaleDateString("fr-FR")}</p>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={t.status}
                        disabled={statusBusyId === t.id}
                        onChange={(e) => handleStatusChange(t, e.target.value)}
                        className="text-xs rounded border border-zinc-300 px-2 py-1 bg-white focus:outline-none disabled:opacity-50"
                      >
                        {STATUS_OPTIONS.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => openReplyModal(t)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-950 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-zinc-800"
                      >
                        <MessageSquare className="h-3.5 w-3.5" />
                        Répondre
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Modale de conversation & réponse SAV */}
      {selectedTicket && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label={`Répondre au ticket ${selectedTicket.number}`}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeReplyModal();
          }}
        >
          <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-2xl">
            {/* En-tête */}
            <div className="flex items-start justify-between gap-3 border-b border-zinc-200 px-4 py-4 sm:gap-4 sm:px-6">
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider text-copper-600">
                  Ticket {selectedTicket.number}
                </p>
                <h3 className="mt-0.5 break-words font-display text-base font-bold text-zinc-950">
                  {selectedTicket.subject}
                </h3>
                <p className="mt-1 break-words text-xs text-zinc-500">
                  {selectedTicket.customerName} · {selectedTicket.customerEmail}
                  {selectedTicket.orderReference
                    ? ` · Commande ${selectedTicket.orderReference}`
                    : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={closeReplyModal}
                disabled={sending}
                aria-label="Fermer"
                className="shrink-0 rounded-lg border border-zinc-200 bg-white p-1.5 text-zinc-500 transition hover:bg-zinc-100 disabled:opacity-50"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Conversation */}
            <div className="flex-1 space-y-3 overflow-y-auto bg-zinc-50 px-4 py-4 sm:px-6">
              {selectedTicket.messages.length === 0 ? (
                <p className="py-6 text-center text-xs text-zinc-500">
                  Aucun message dans ce ticket.
                </p>
              ) : (
                selectedTicket.messages.map((m) => (
                  <div
                    key={m.id}
                    className={`flex ${m.senderRole === "admin" ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-xl px-3.5 py-2.5 text-xs shadow-sm ${
                        m.senderRole === "admin"
                          ? "bg-zinc-950 text-white"
                          : "border border-zinc-200 bg-white text-zinc-800"
                      }`}
                    >
                      <p
                        className={`mb-1 text-[10px] font-semibold ${
                          m.senderRole === "admin" ? "text-zinc-300" : "text-zinc-500"
                        }`}
                      >
                        {m.senderName}
                        {m.createdAt
                          ? ` · ${new Date(m.createdAt).toLocaleString("fr-FR", {
                              dateStyle: "short",
                              timeStyle: "short",
                            })}`
                          : ""}
                      </p>
                      <p className="whitespace-pre-wrap leading-relaxed">{m.body}</p>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Réponse */}
            <div className="border-t border-zinc-200 px-4 py-4 sm:px-6">
              <label
                htmlFor={`reply-${selectedTicket.id}`}
                className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-zinc-500"
              >
                Votre réponse (envoyée par e-mail au client)
              </label>
              <textarea
                id={`reply-${selectedTicket.id}`}
                value={replyBody}
                onChange={(e) => setReplyBody(e.target.value)}
                rows={4}
                maxLength={2000}
                disabled={sending}
                placeholder="Bonjour, nous avons bien pris en compte votre demande…"
                className="input-field w-full resize-y text-xs leading-relaxed disabled:opacity-60"
              />
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <span className="text-[10px] text-zinc-400">
                  {replyBody.length}/2000
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={closeReplyModal}
                    disabled={sending}
                    className="rounded-xl border border-zinc-200 bg-white px-4 py-2 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-100 disabled:opacity-50"
                  >
                    Annuler
                  </button>
                  <button
                    type="button"
                    onClick={submitReply}
                    disabled={sending || replyBody.trim().length < 5}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-copper-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-copper-700 disabled:opacity-50"
                  >
                    {sending ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Send className="h-3.5 w-3.5" />
                    )}
                    {sending ? "Envoi…" : "Envoyer la réponse"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
