"use client";

import React, { useCallback, useEffect, useState } from "react";
import { MessageSquare, Search, Clock, CheckCircle2, X } from "lucide-react";
import { useAdminUI } from "@/components/admin/AdminUIProvider";

interface TicketRow {
  id: string;
  number: string;
  customerName: string;
  customerEmail: string;
  subject: string;
  status: string;
  createdAt: string;
  messageCount: number;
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

  const fetchTickets = useCallback(async () => {
    setLoading(true);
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
            messageCount: Array.isArray(t.messages) ? t.messages.length : 0,
          }))
        );
      }
    } catch {
      // Ignorer
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTickets();
  }, [fetchTickets]);

  const filtered = tickets.filter((t) => {
    const q = query.toLowerCase();
    const matchQuery =
      t.number.toLowerCase().includes(q) ||
      t.customerName.toLowerCase().includes(q) ||
      t.subject.toLowerCase().includes(q);
    const matchStatus = statusFilter === "all" || t.status === statusFilter;
    return matchQuery && matchStatus;
  });

  const handleStatusChange = async (ticket: TicketRow, newStatus: string) => {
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
    }
  };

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
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm border-collapse">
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
                        onChange={(e) => handleStatusChange(t, e.target.value)}
                        className="text-xs rounded border border-zinc-300 px-2 py-1 bg-white focus:outline-none"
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
                        className="text-xs font-semibold text-copper-600 hover:underline"
                      >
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
    </div>
  );
}
