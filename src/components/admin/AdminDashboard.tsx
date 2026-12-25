"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Package,
  ShoppingCart,
  MessageSquare,
  AlertTriangle,
  BarChart3,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useStore } from "@/context/StoreContext";
import { useAdminUI } from "@/components/admin/AdminUIProvider";
import { formatPrice, formatDate, getOrderStatusLabel } from "@/lib/format";
import { ConsumerStudyAnswer, OrderStatus } from "@/types/store";

const MOTIVATION_LABELS: Record<ConsumerStudyAnswer["motivation"], string> = {
  style_quotidien: "Style du quotidien",
  cadeau: "Cadeau personnalisé",
  qualite_matiere: "Qualité coton & grammage",
  edition_limitee: "Édition capsule limitée",
  decouverte_marque: "Découverte ZAMBIA STORE",
};

const STATUS_BADGE: Record<string, string> = {
  payee: "bg-emerald-50 text-emerald-700 border-emerald-200",
  en_preparation: "bg-amber-50 text-amber-700 border-amber-200",
  expediee: "bg-sky-50 text-sky-700 border-sky-200",
  livree: "bg-emerald-50 text-emerald-700 border-emerald-200",
  en_attente_paiement: "bg-zinc-100 text-zinc-700 border-zinc-200",
  annulee: "bg-red-50 text-red-700 border-red-200",
  remboursee: "bg-red-50 text-red-700 border-red-200",
  brouillon: "bg-zinc-100 text-zinc-600 border-zinc-200",
};

export function AdminDashboard() {
  const router = useRouter();
  const { locale, refreshCatalog } = useStore();
  const { toast, confirmAction } = useAdminUI();
  const [stats, setStats] = useState<{
    totalOrders: number;
    demoRevenueCents: number;
    openTickets: number;
    lowStockCount: number;
    totalProducts: number;
    publishedColors: number;
    recentOrders: Array<{
      id: string;
      reference: string;
      customerName: string;
      totalCents: number;
      status: OrderStatus;
      createdAt: string;
    }>;
    lowStockVariants: Array<{
      id: string;
      sku: string;
      size: string;
      material: string;
      stock: number;
    }>;
    studyTotal: number;
    studyBreakdown: Array<{
      motivation: ConsumerStudyAnswer["motivation"];
      count: number;
      percent: number;
    }>;
    studyNotes: Array<{
      reference: string;
      customerName: string;
      motivation: ConsumerStudyAnswer["motivation"];
      note: string;
    }>;
  }>({
    totalOrders: 0,
    demoRevenueCents: 0,
    openTickets: 0,
    lowStockCount: 0,
    totalProducts: 0,
    publishedColors: 0,
    recentOrders: [],
    lowStockVariants: [],
    studyTotal: 0,
    studyBreakdown: [],
    studyNotes: [],
  });
  const [loading, setLoading] = useState(true);

  const fetchStats = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin", { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        const ordersList: any[] = json.orders || [];
        const answers = ordersList.filter((o) => o.consumerAnswer?.motivation);
        const countByMot = new Map<ConsumerStudyAnswer["motivation"], number>();
        for (const o of answers) {
          const mot = o.consumerAnswer.motivation as ConsumerStudyAnswer["motivation"];
          countByMot.set(mot, (countByMot.get(mot) || 0) + 1);
        }
        const studyBreakdown = Array.from(countByMot.entries())
          .map(([motivation, count]) => ({
            motivation,
            count,
            percent: answers.length > 0 ? Math.round((count / answers.length) * 100) : 0,
          }))
          .sort((a, b) => b.count - a.count);

        const studyNotes = answers
          .filter((o) => o.consumerAnswer?.note)
          .slice(0, 4)
          .map((o) => ({
            reference: o.reference as string,
            customerName: o.customerName as string,
            motivation: o.consumerAnswer.motivation as ConsumerStudyAnswer["motivation"],
            note: o.consumerAnswer.note as string,
          }));

        setStats({
          totalOrders: json.stats?.totalOrders ?? 0,
          demoRevenueCents: json.stats?.demoRevenueCents ?? 0,
          openTickets: json.stats?.openTickets ?? 0,
          lowStockCount: json.stats?.lowStockCount ?? 0,
          totalProducts: json.stats?.totalProducts ?? 0,
          publishedColors: json.stats?.publishedColors ?? 0,
          recentOrders: ordersList.slice(0, 5).map((o: any) => ({
            id: o.id,
            reference: o.reference,
            customerName: o.customerName,
            totalCents: o.totalCents,
            status: o.status as OrderStatus,
            createdAt: o.createdAt,
          })),
          lowStockVariants: (json.lowStockVariants || []).slice(0, 6).map((v: any) => ({
            id: v.id,
            sku: v.sku,
            size: v.size,
            material: v.material,
            stock: v.stock,
          })),
          studyTotal: answers.length,
          studyBreakdown,
          studyNotes,
        });
      }
    } catch {
      // Ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  const handleRestock = async (variantId: string, sku: string) => {
    const ok = await confirmAction({
      title: "Réapprovisionner le stock",
      description: `Ajouter 15 unités à la variante ${sku} ?`,
      confirmLabel: "Réapprovisionner (+15)",
    });
    if (!ok) return;
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_variant_stock",
          variantId,
          stock: 15,
        }),
      });
      if (res.ok) {
        await fetchStats();
        await refreshCatalog();
        toast.success(`Stock mis à jour pour ${sku} (+15).`);
      } else {
        toast.error("Impossible de mettre à jour le stock.");
      }
    } catch {
      toast.error("Erreur réseau.");
    }
  };

  const kpis = [
    {
      icon: ShoppingCart,
      label: locale === "fr" ? "Chiffre d'affaires" : "Revenue",
      value: formatPrice(stats.demoRevenueCents, locale),
      sub: `${stats.totalOrders} ${locale === "fr" ? "commande(s)" : "order(s)"}`,
      iconWrap: "bg-emerald-50 text-emerald-700",
    },
    {
      icon: MessageSquare,
      label: locale === "fr" ? "Tickets SAV ouverts" : "Open tickets",
      value: String(stats.openTickets),
      sub: locale === "fr" ? "En attente de traitement" : "Pending review",
      iconWrap: "bg-orange-50 text-copper-600",
    },
    {
      icon: AlertTriangle,
      label: locale === "fr" ? "Stock faible (≤ 3)" : "Low stock (≤ 3)",
      value: String(stats.lowStockCount),
      sub: locale === "fr" ? "Variantes à réappro." : "Variants to restock",
      iconWrap: "bg-red-50 text-red-600",
    },
    {
      icon: Package,
      label: locale === "fr" ? "Catalogue actif" : "Active catalog",
      value: String(stats.totalProducts),
      sub: `${stats.publishedColors} ${locale === "fr" ? "couleurs publiées" : "published colors"}`,
      iconWrap: "bg-zinc-100 text-zinc-700",
    },
  ];

  if (loading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-28 animate-pulse rounded-xl border border-zinc-200 bg-white" />
        ))}
      </div>
    );
  }

  return (
    <div className="font-admin space-y-6">
      {/* KPI Grid — crisp flat borders, uniform baselines */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="flex flex-col justify-between rounded-xl border border-zinc-200/90 bg-white p-5 transition hover:border-zinc-300"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-xs font-medium text-zinc-500">{kpi.label}</p>
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${kpi.iconWrap}`}
                >
                  <Icon className="h-4 w-4 stroke-[1.85]" />
                </span>
              </div>
              <p className="mt-3 font-display text-2xl font-bold tracking-tight text-zinc-950">
                {kpi.value}
              </p>
              <p className="mt-1 truncate text-xs text-zinc-400">{kpi.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Main Panels */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent Orders */}
        <section className="rounded-xl border border-zinc-200/90 bg-white">
          <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-4">
            <h2 className="text-sm font-bold text-zinc-950">
              {locale === "fr" ? "Commandes récentes" : "Recent orders"}
            </h2>
            <button
              type="button"
              onClick={() => router.push("/zsadmin?tab=orders")}
              className="text-xs font-semibold text-zinc-500 transition hover:text-zinc-950"
            >
              {locale === "fr" ? "Tout voir" : "View all"}
            </button>
          </div>

          <div className="divide-y divide-zinc-100">
            {stats.recentOrders.length > 0 ? (
              stats.recentOrders.map((o) => {
                const badgeClass =
                  STATUS_BADGE[o.status] || "bg-zinc-100 text-zinc-700 border-zinc-200";
                return (
                  <div
                    key={o.id}
                    className="flex items-center justify-between gap-3 px-5 py-3.5 transition hover:bg-zinc-50/70"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-zinc-950">
                        {o.reference}
                      </p>
                      <p className="truncate text-xs text-zinc-500">
                        {o.customerName} · {formatDate(o.createdAt, locale)}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <p className="text-sm font-bold text-zinc-950">
                        {formatPrice(o.totalCents, locale)}
                      </p>
                      <span
                        className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold ${badgeClass}`}
                      >
                        {getOrderStatusLabel(o.status, locale)}
                      </span>
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="px-5 py-10 text-center text-xs text-zinc-500">
                {locale === "fr" ? "Aucune commande récente." : "No recent orders."}
              </p>
            )}
          </div>
        </section>

        {/* Low Stock Alerts — clean list without chunky scrollbar */}
        <section className="rounded-xl border border-zinc-200/90 bg-white">
          <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-4">
            <h2 className="text-sm font-bold text-zinc-950">
              {locale === "fr" ? "Alertes de stock" : "Low stock alerts"}
            </h2>
            <button
              type="button"
              onClick={() => router.push("/zsadmin?tab=products")}
              className="text-xs font-semibold text-zinc-500 transition hover:text-zinc-950"
            >
              {locale === "fr" ? "Gérer le stock" : "Manage stock"}
            </button>
          </div>

          <div className="divide-y divide-zinc-100">
            {stats.lowStockVariants.length > 0 ? (
              stats.lowStockVariants.map((v) => (
                <div
                  key={v.id}
                  className="flex items-center justify-between gap-3 px-5 py-3 transition hover:bg-zinc-50/70"
                >
                  <div className="min-w-0">
                    <p className="truncate font-mono text-xs font-semibold text-zinc-950">
                      {v.sku}
                    </p>
                    <p className="truncate text-xs text-zinc-500">
                      {v.size} · {v.material}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                        v.stock === 0
                          ? "border-red-200 bg-red-50 text-red-700"
                          : "border-amber-200 bg-amber-50 text-amber-700"
                      }`}
                    >
                      {v.stock === 0 ? "Rupture" : `${v.stock} rest.`}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRestock(v.id, v.sku)}
                      className="rounded-lg bg-zinc-950 px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-zinc-800"
                    >
                      +15
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <p className="px-5 py-10 text-center text-xs text-zinc-500">
                {locale === "fr" ? "Aucune alerte de stock." : "No low stock alerts."}
              </p>
            )}
          </div>
        </section>
      </div>

      {/* Synthèse Étude de Consommation */}
      <section className="rounded-xl border border-zinc-200/90 bg-white">
        <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-4">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-zinc-700" />
            <h2 className="text-sm font-bold text-zinc-950">
              {locale === "fr"
                ? "Étude de consommation — Motivations d'achat"
                : "Consumer study — Purchase motivations"}
            </h2>
          </div>
          <span className="text-xs font-semibold text-zinc-500">
            {stats.studyTotal} {locale === "fr" ? "réponse(s)" : "response(s)"}
          </span>
        </div>

        {stats.studyTotal === 0 ? (
          <p className="px-5 py-8 text-center text-xs text-zinc-500">
            {locale === "fr"
              ? "Aucune réponse d'étude de consommation enregistrée pour le moment."
              : "No consumer study responses recorded yet."}
          </p>
        ) : (
          <div className="grid gap-6 p-5 lg:grid-cols-2">
            <div className="space-y-3">
              {stats.studyBreakdown.map((row) => (
                <div key={row.motivation}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-zinc-800">
                      {MOTIVATION_LABELS[row.motivation]}
                    </span>
                    <span className="font-bold text-zinc-950">
                      {row.count} ({row.percent}%)
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-zinc-100">
                    <div
                      className="h-full rounded-full bg-zinc-950"
                      style={{ width: `${row.percent}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {stats.studyNotes.length > 0 && (
              <div className="space-y-2.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                  {locale === "fr" ? "Commentaires clients récents" : "Recent customer notes"}
                </p>
                {stats.studyNotes.map((n) => (
                  <div
                    key={n.reference}
                    className="rounded-lg border border-zinc-100 bg-zinc-50/80 p-3 text-xs"
                  >
                    <p className="text-zinc-700">« {n.note} »</p>
                    <p className="mt-1 text-[11px] text-zinc-400">
                      {n.customerName} · {n.reference} · {MOTIVATION_LABELS[n.motivation]}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
