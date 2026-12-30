"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Search, ExternalLink, Download, AlertCircle, MapPin, ChevronDown, ChevronUp, Mail } from "lucide-react";
import { formatPrice, formatDate } from "@/lib/format";
import { useAdminUI } from "@/components/admin/AdminUIProvider";

interface OrderItemSummary {
  productTitle: string;
  size: string;
  colorName: string;
  material: string;
  customPrintText?: string;
  quantity: number;
  unitPriceCents: number;
}

interface OrderShippingAddress {
  fullName?: string;
  line1: string;
  line2?: string;
  postalCode: string;
  city: string;
  country: string;
}

interface OrderRow {
  id: string;
  reference: string;
  trackingToken: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  shippingAddress?: OrderShippingAddress;
  items: OrderItemSummary[];
  promoCode?: string;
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
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [resendingOrderId, setResendingOrderId] = useState<string | null>(null);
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
            customerPhone: o.customerPhone ? String(o.customerPhone) : undefined,
            shippingAddress: o.shippingAddress
              ? {
                  fullName: o.shippingAddress.fullName ? String(o.shippingAddress.fullName) : undefined,
                  line1: String(o.shippingAddress.line1 || ""),
                  line2: o.shippingAddress.line2 ? String(o.shippingAddress.line2) : undefined,
                  postalCode: String(o.shippingAddress.postalCode || ""),
                  city: String(o.shippingAddress.city || ""),
                  country: String(o.shippingAddress.country || ""),
                }
              : undefined,
            items: Array.isArray(o.items)
              ? o.items.map((it: any) => ({
                  productTitle: String(it.productTitle || ""),
                  size: String(it.size || ""),
                  colorName: String(it.colorName || ""),
                  material: String(it.material || ""),
                  customPrintText: it.customPrintText ? String(it.customPrintText) : undefined,
                  quantity: Number(it.quantity || 1),
                  unitPriceCents: Number(it.unitPriceCents || 0),
                }))
              : [],
            promoCode: o.promoCode ? String(o.promoCode) : undefined,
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
      o.customerEmail.toLowerCase().includes(q) ||
      (o.shippingAddress?.city || "").toLowerCase().includes(q) ||
      (o.shippingAddress?.country || "").toLowerCase().includes(q);
    const matchStatus = statusFilter === "all" || o.status === statusFilter;
    return matchQuery && matchStatus;
  });

  const handleStatusChange = async (order: OrderRow, newStatus: string) => {
    const label = STATUS_OPTIONS.find((s) => s.id === newStatus)?.label || newStatus;
    const isRefund = newStatus === "remboursee";
    const isStripeOrder = order.paymentMethod === "stripe";
    const ok = await confirmAction({
      title: isRefund
        ? `Rembourser la commande ${order.reference}`
        : `Modifier la commande ${order.reference}`,
      description: isRefund
        ? isStripeOrder
          ? `Passer le statut vers « ${label} » déclenchera immédiatement le remboursement réel sur la carte bancaire du client via Stripe et enverra l'e-mail de confirmation.`
          : `Passer le statut vers « ${label} » ? Pensez à effectuer le transfert Mobile Money / virement sous 24h maximum vers le client ; l'e-mail de confirmation sera envoyé.`
        : `Passer le statut vers « ${label} » ? Un e-mail sera envoyé au client et une copie à l'administrateur.`,
      confirmLabel: isRefund ? "Confirmer le remboursement" : "Confirmer",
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
        const refundNote = json.refundedViaStripe
          ? ` Remboursement Stripe émis (${json.refundId}).`
          : "";
        if (json.emailSent) {
          toast.success(
            `Statut de ${order.reference} mis à jour.${refundNote} E-mail envoyé au client${
              json.adminEmailSent ? " et copie admin envoyée." : " (copie admin non confirmée)."
            }`
          );
        } else {
          toast.success(
            `Statut de ${order.reference} mis à jour.${refundNote} E-mail client non envoyé${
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

  const handleResendAdminEmail = async (order: OrderRow) => {
    setResendingOrderId(order.id);
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "resend_admin_order_email",
          orderId: order.id,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.ok) {
        toast.success(
          `Alerte de ${order.reference} envoyée à ${(json.recipients || []).join(", ")}.`
        );
      } else {
        toast.error(
          (json.errors && json.errors[0]) ||
            json.error ||
            "Impossible de renvoyer l'e-mail admin."
        );
      }
    } catch {
      toast.error("Erreur réseau lors de l'envoi.");
    } finally {
      setResendingOrderId(null);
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
      "Telephone",
      "Adresse",
      "Code postal",
      "Ville",
      "Pays",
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
        o.customerPhone || "",
        [o.shippingAddress?.line1, o.shippingAddress?.line2].filter(Boolean).join(", "),
        o.shippingAddress?.postalCode || "",
        o.shippingAddress?.city || "",
        o.shippingAddress?.country || "",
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
                Livraison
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
                <td colSpan={7} className="px-4 py-8 text-center text-sm text-zinc-500">
                  Aucune commande trouvée.
                </td>
              </tr>
            ) : (
              filtered.map((o) => {
                const isExpanded = expandedId === o.id;
                return (
                  <React.Fragment key={o.id}>
                    <tr className="hover:bg-zinc-50 transition">
                      <td className="px-4 py-3">
                        <p className="font-bold text-zinc-950">{o.reference}</p>
                        <p className="text-[10px] text-zinc-500">
                          {o.itemsCount} article(s)
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-zinc-900">{o.customerName}</p>
                        <p className="text-[10px] text-zinc-500">{o.customerEmail}</p>
                        {o.customerPhone && (
                          <p className="text-[10px] text-zinc-500">{o.customerPhone}</p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {o.shippingAddress ? (
                          <div className="text-xs text-zinc-700 max-w-[210px]">
                            <p className="font-medium text-zinc-900 truncate">
                              {o.shippingAddress.line1}
                            </p>
                            <p className="text-[11px] text-zinc-500 truncate">
                              {o.shippingAddress.postalCode} {o.shippingAddress.city} ·{" "}
                              {o.shippingAddress.country}
                            </p>
                          </div>
                        ) : (
                          <span className="text-xs text-zinc-400">—</span>
                        )}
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
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setExpandedId(isExpanded ? null : o.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-xs font-semibold text-zinc-800 transition hover:border-zinc-950 hover:text-zinc-950"
                          >
                            <span>Détails</span>
                            {isExpanded ? (
                              <ChevronUp className="h-3 w-3" />
                            ) : (
                              <ChevronDown className="h-3 w-3" />
                            )}
                          </button>
                          {o.trackingToken && (
                            <Link
                              href={`/confirmation/${encodeURIComponent(o.trackingToken)}`}
                              target="_blank"
                              className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-xs font-semibold text-zinc-800 transition hover:border-zinc-950 hover:text-zinc-950"
                            >
                              <span>Reçu</span>
                              <ExternalLink className="h-3 w-3" />
                            </Link>
                          )}
                        </div>
                      </td>
                    </tr>
                    {isExpanded && (
                      <tr className="bg-zinc-50/70">
                        <td colSpan={7} className="px-4 py-4">
                          <div className="grid gap-4 md:grid-cols-2 text-xs">
                            <div className="rounded-xl border border-zinc-200 bg-white p-3.5 space-y-1">
                              <p className="flex items-center gap-1.5 font-bold text-zinc-950">
                                <MapPin className="h-3.5 w-3.5 text-copper-600" />
                                Adresse d&apos;expédition
                              </p>
                              <p className="font-semibold text-zinc-900">
                                {o.shippingAddress?.fullName || o.customerName}
                              </p>
                              <p className="text-zinc-700">
                                {o.shippingAddress?.line1}
                                {o.shippingAddress?.line2 ? `, ${o.shippingAddress.line2}` : ""}
                              </p>
                              <p className="text-zinc-700">
                                {o.shippingAddress?.postalCode} {o.shippingAddress?.city},{" "}
                                {o.shippingAddress?.country}
                              </p>
                              {o.customerPhone && (
                                <p className="text-zinc-600 pt-1">
                                  Tél : <span className="font-mono font-semibold">{o.customerPhone}</span>
                                </p>
                              )}
                            </div>
                            <div className="rounded-xl border border-zinc-200 bg-white p-3.5 space-y-2">
                              <p className="font-bold text-zinc-950">
                                Articles commandés ({o.items.length})
                              </p>
                              <ul className="space-y-1.5">
                                {o.items.map((item, idx) => (
                                  <li
                                    key={idx}
                                    className="flex items-start justify-between gap-2 border-b border-zinc-100 pb-1.5 last:border-0 last:pb-0"
                                  >
                                    <div>
                                      <p className="font-semibold text-zinc-900">
                                        {item.quantity}× {item.productTitle}
                                      </p>
                                      <p className="text-[11px] text-zinc-500">
                                        {item.size} · {item.colorName} · {item.material}
                                        {item.customPrintText
                                          ? ` · Flocage : « ${item.customPrintText} »`
                                          : ""}
                                      </p>
                                    </div>
                                    <span className="font-bold text-zinc-950">
                                      {formatPrice(item.unitPriceCents * item.quantity, "fr")}
                                    </span>
                                  </li>
                                ))}
                              </ul>
                              <div className="pt-1 text-[11px] text-zinc-500 flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap gap-x-4 gap-y-1">
                                  <span>Paiement : {o.paymentMethod}</span>
                                  {o.paymentRef && <span>Réf. {o.paymentRef}</span>}
                                  {o.promoCode && <span>Code promo : {o.promoCode}</span>}
                                </div>
                                <button
                                  type="button"
                                  disabled={resendingOrderId === o.id}
                                  onClick={() => handleResendAdminEmail(o)}
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-zinc-800 transition hover:border-zinc-950 hover:text-zinc-950 disabled:opacity-50"
                                >
                                  <Mail className="h-3 w-3" />
                                  {resendingOrderId === o.id
                                    ? "Envoi..."
                                    : "Renvoyer l'alerte admin"}
                                </button>
                              </div>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
