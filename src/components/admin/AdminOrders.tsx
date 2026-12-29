"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Search, ExternalLink, Download, AlertCircle } from "lucide-react";
import { formatPrice, formatDate } from "@/lib/format";
import { useAdminUI } from "@/components/admin/AdminUIProvider";

interface OrderRow {
  id: string;
  reference: string;
  trackingToken: string;
  customerName: string;
  customerEmail: string;
  totalCents: number;
  status: string;
  createdAt: string;
  itemsCount: number;
  paymentMethod: string;
  paymentRef?: string;
}

const STATUS_OPTIONS = [
  { id: "en_attente_paiement", label: "En attente paiement" },
  { id: "payee", label: "Payée" },
  { id: "en_preparation", label: "En préparation" },
  { id: "expediee", label: "Expédiée" },
  { id: "livree", label: "Livrée" },
  { id: "annulee", label: "Annulée" },
  { id: "remboursee", label: "Remboursée" },
];

export function AdminOrders() {
  const { toast, confirmAction } = useAdminUI();
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [emailConfig, setEmailConfig] = useState<{
    configured: boolean;
    missing: string[];
    usingTestSender: boolean;
  } | null>(null);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin", { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        setEmailConfig(json.emailConfig || null);
        setOrders(
          (json.orders || []).map((o: any) => ({
            id: String(o.id || ""),
            reference: String(o.reference || ""),
            trackingToken: String(o.trackingToken || ""),
            customerName: String(o.customerName || ""),
            customerEmail: String(o.customerEmail || ""),
            totalCents: Number(o.totalCents || 0),
            status: String(o.status || "payee"),
            createdAt: String(o.createdAt || ""),
            itemsCount: Array.isArray(o.items) ? o.items.length : 0,
            paymentMethod: String(o.paymentMethod || "—"),
            paymentRef: o.paymentRef,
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
    fetchOrders();
  }, [fetchOrders]);

  const filtered = orders.filter((o) => {
    const q = query.toLowerCase();
    const matchQuery =
      o.reference.toLowerCase().includes(q) ||
      o.customerName.toLowerCase().includes(q) ||
      o.customerEmail.toLowerCase().includes(q);
    const matchStatus = statusFilter === "all" || o.status === statusFilter;
    return matchQuery && matchStatus;
  });

  const handleStatusChange = async (order: OrderRow, newStatus: string) => {
    const label = STATUS_OPTIONS.find((s) => s.id === newStatus)?.label || newStatus;
    const ok = await confirmAction({
      title: `Modifier la commande ${order.reference}`,
      description: `Passer le statut vers « ${label} » ? Un e-mail sera envoyé au client et une copie à l'administrateur.`,
      confirmLabel: "Confirmer",
    });
    if (!ok) return;
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_order_status",
          orderId: order.id,
          status: newStatus,
        }),
      });
      if (res.ok) {
        const json = await res.json().catch(() => ({}));
        await fetchOrders();
        if (json.emailSent) {
          toast.success(
            `Statut de ${order.reference} mis à jour. E-mail envoyé au client${
              json.adminEmailSent ? " et copie admin envoyée." : " (copie admin non confirmée)."
            }`
          );
        } else {
          toast.success(
            `Statut de ${order.reference} mis à jour. E-mail client non envoyé${
              json.emailError ? ` : ${json.emailError}` : " (service e-mail à vérifier)."
            }`
          );
        }
      } else {
        const json = await res.json().catch(() => ({}));
        toast.error(json.error || "Échec de la mise à jour.");
      }
    } catch {
      toast.error("Erreur réseau.");
    }
  };

  const handleExportCsv = () => {
    if (filtered.length === 0) {
      toast.error("Aucune commande à exporter.");
      return;
    }
    const headers = [
      "Reference",
      "Date",
      "Client",
      "Email",
      "Articles",
      "Total (EUR)",
      "Paiement",
      "Ref Paiement",
      "Statut",
    ];
    const escapeCell = (v: string | number) =>
      `"${String(v ?? "").replace(/"/g, '""')}"`;

    const rows = filtered.map((o) =>
      [
        o.reference,
        formatDate(o.createdAt, "fr"),
        o.customerName,
        o.customerEmail,
        o.itemsCount,
        (o.totalCents / 100).toFixed(2).replace(".", ","),
        o.paymentMethod,
        o.paymentRef || "",
        STATUS_OPTIONS.find((s) => s.id === o.status)?.label || o.status,
      ]
        .map(escapeCell)
        .join(";")
    );

    const csvContent = "\uFEFF" + [headers.join(";"), ...rows].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const today = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `Commandes-ZAMBIA-STORE-${today}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`${filtered.length} commande(s) exportée(s) en CSV.`);
  };

  if (loading) {
    return (
      <div className="font-admin flex flex-col items-center justify-center py-20 text-center">
        <p className="text-sm text-zinc-600">Chargement des commandes…</p>
      </div>
    );
  }

  return (
    <div className="font-admin space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-zinc-950">
            Gestion des commandes ({filtered.length})
          </h2>
          <p className="text-sm text-zinc-500">
            Suivez et mettez à jour le statut des commandes clients.
          </p>
        </div>
        <div className="relative flex-1 lg:w-64">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Référence, client, e-mail…"
            className="input-field pl-9"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="input-field lg:w-48"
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
          onClick={handleExportCsv}
          className="inline-flex h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl border border-zinc-300 bg-white px-4 text-xs font-bold text-zinc-900 transition hover:border-zinc-950 hover:bg-zinc-50"
        >
          <Download className="h-3.5 w-3.5" />
          Exporter CSV
        </button>
      </div>

      {emailConfig && !emailConfig.configured && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-900">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            <strong>E-mails transactionnels non configurés :</strong> les clients et
            l&apos;administrateur ne recevront pas de notifications tant que{" "}
            {emailConfig.missing.length > 0
              ? emailConfig.missing.join(" et ")
              : "EMAIL_FROM"}{" "}
            ne sera pas configuré (Resend). Rendez-vous dans{" "}
            <strong>Paramètres → Général &amp; Vitrine</strong> pour tester l&apos;envoi.
          </p>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-left text-sm border-collapse">
          <thead>
            <tr className="border-b border-zinc-200 bg-zinc-50">
              <th className="px-4 py-3 text-[10px] font-bold uppercase text-zinc-500">
                Référence
              </th>
              <th className="px-4 py-3 text-[10px] font-bold uppercase text-zinc-500">
                Client
              </th>
              <th className="px-4 py-3 text-[10px] font-bold uppercase text-zinc-500">
                Date
              </th>
              <th className="px-4 py-3 text-[10px] font-bold uppercase text-zinc-500">
                Total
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
                  Aucune commande trouvée.
                </td>
              </tr>
            ) : (
              filtered.map((o) => (
                <tr
                  key={o.id}
                  className="hover:bg-zinc-50 transition"
                >
                  <td className="px-4 py-3">
                    <p className="font-bold text-zinc-950">{o.reference}</p>
                    <p className="text-[10px] text-zinc-500">
                      {o.itemsCount} article(s)
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-zinc-900">{o.customerName}</p>
                    <p className="text-[10px] text-zinc-500">{o.customerEmail}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="text-zinc-600">{formatDate(o.createdAt, "fr")}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-bold text-zinc-950">
                      {formatPrice(o.totalCents, "fr")}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={o.status}
                      onChange={(e) => handleStatusChange(o, e.target.value)}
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
                    {o.trackingToken ? (
                      <Link
                        href={`/confirmation/${encodeURIComponent(o.trackingToken)}`}
                        target="_blank"
                        className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-xs font-semibold text-zinc-800 transition hover:border-zinc-950 hover:text-zinc-950"
                      >
                        <span>Voir le reçu</span>
                        <ExternalLink className="h-3 w-3" />
                      </Link>
                    ) : (
                      <span className="text-xs text-zinc-400">—</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
