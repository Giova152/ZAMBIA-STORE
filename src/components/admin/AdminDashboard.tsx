"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  MessageSquare,
  AlertTriangle,
  Truck,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { formatPrice, formatDate } from "@/lib/format";

interface StatCard {
  icon: React.ElementType;
  label: string;
  value: string;
  sub: string;
  color: "emerald" | "copper" | "red" | "zinc";
}

export function AdminDashboard() {
  const { locale, refreshCatalog } = useStore();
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
      status: string;
      createdAt: string;
    }>;
    lowStockVariants: Array<{
      id: string;
      sku: string;
      size: string;
      material: string;
      stock: number;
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
  });
  const [loading, setLoading] = useState(true);

  const fetchStats = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin", { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        setStats({
          totalOrders: json.stats?.totalOrders ?? 0,
          demoRevenueCents: json.stats?.demoRevenueCents ?? 0,
          openTickets: json.stats?.openTickets ?? 0,
          lowStockCount: json.stats?.lowStockCount ?? 0,
          totalProducts: json.stats?.totalProducts ?? 0,
          publishedColors: json.stats?.publishedColors ?? 0,
          recentOrders: (json.orders || []).slice(0, 5).map((o: any) => ({
            id: o.id,
            reference: o.reference,
            customerName: o.customerName,
            totalCents: o.totalCents,
            status: o.status,
            createdAt: o.createdAt,
          })),
          lowStockVariants: (json.lowStockVariants || []).slice(0, 10).map((v: any) => ({
            id: v.id,
            sku: v.sku,
            size: v.size,
            material: v.material,
            stock: v.stock,
          })),
        });
      }
    } catch {
      // Ignorer
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  const handleRestock = (variantId: string, sku: string) => {
    if (
      window.confirm(`Réapprovisionner la variante ${sku} (+15 unités) ?`)
    ) {
      fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_variant_stock",
          variantId,
          stock: 15,
        }),
      })
        .then(async (r) => {
          if (r.ok) {
            await fetchStats();
            await refreshCatalog();
          }
        })
        .catch(() => {});
    }
  };

  const statCards: StatCard[] = [
    {
      icon: ShoppingCart,
      label: locale === "fr" ? "Ventes de démonstration" : "Demo sales",
      value: formatPrice(stats.demoRevenueCents, locale),
      sub: `${stats.totalOrders} commande(s)`,
      color: "emerald",
    },
    {
      icon: MessageSquare,
      label: locale === "fr" ? "Demandes SAV actives" : "Open support tickets",
      value: String(stats.openTickets),
      sub: locale === "fr" ? "Suivi en temps réel" : "Real-time tracking",
      color: "copper",
    },
    {
      icon: AlertTriangle,
      label: locale === "fr" ? "Alertes stock faible (≤ 3)" : "Low stock alerts",
      value: String(stats.lowStockCount),
      sub: locale === "fr" ? "Variantes à réapprovisionner" : "Variants to restock",
      color: "red",
    },
    {
      icon: Package,
      label: locale === "fr" ? "Catalogue actif" : "Active catalog",
      value: String(stats.totalProducts),
      sub: `${stats.publishedColors} couleur(s) publiée(s)`,
      color: "zinc",
    },
  ];

  const colorConfig: Record<StatCard["color"], { bg: string; text: string; icon: string }> = {
    emerald: { bg: "bg-emeraldBrand-100", text: "text-emeraldBrand-800", icon: "text-emeraldBrand-700" },
    copper: { bg: "bg-copper-100", text: "text-copper-700", icon: "text-copper-600" },
    red: { bg: "bg-red-100", text: "text-red-700", icon: "text-red-600" },
    zinc: { bg: "bg-zinc-100", text: "text-zinc-700", icon: "text-zinc-600" },
  };

  if (loading) {
    return (
      <div className="font-admin flex flex-col items-center justify-center py-20 text-center">
        <p className="text-sm text-zinc-600">Chargement du tableau de bord…</p>
      </div>
    );
  }

  return (
    <div className="font-admin space-y-8">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((card, idx) => {
          const cfg = colorConfig[card.color];
          const Icon = card.icon;
          return (
            <div
              key={idx}
              className="card-surface p-5 sm:p-6"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-zinc-500">{card.label}</p>
                  <p className="mt-1 font-display text-2xl font-bold text-zinc-950">
                    {card.value}
                  </p>
                  <p className="mt-0.5 text-xs text-zinc-500">{card.sub}</p>
                </div>
                <div className={`p-2.5 rounded-xl ${cfg.bg} ${cfg.text}`}>
                  <Icon className="h-5 w-5" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent Orders */}
        <div className="card-surface p-5 sm:p-6">
          <div className="flex items-center gap-2 mb-4">
            <LayoutDashboard className="h-4 w-4 text-copper-600" />
            <h2 className="font-display font-bold text-lg text-zinc-950">
              {locale === "fr" ? "Commandes récentes" : "Recent orders"}
            </h2>
          </div>
          <div className="space-y-3">
            {stats.recentOrders.length > 0 ? (
              stats.recentOrders.map((o) => (
                <div
                  key={o.id}
                  className="flex items-center justify-between rounded-xl bg-zinc-50 px-3.5 py-2.5 text-xs sm:text-sm"
                >
                  <div>
                    <p className="font-bold text-zinc-950">{o.reference}</p>
                    <p className="text-zinc-600">
                      {formatDate(o.createdAt, locale)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-zinc-950">
                      {formatPrice(o.totalCents, locale)}
                    </p>
                    <p className="text-[10px] font-semibold text-emeraldBrand-700 uppercase">
                      {o.status}
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-xs text-zinc-500 text-center py-4">
                {locale === "fr" ? "Aucune commande récente." : "No recent orders."}
              </p>
            )}
          </div>
        </div>

        {/* Low Stock Alerts */}
        <div className="card-surface p-5 sm:p-6">
          <div className="flex items-center gap-2 mb-4">
            <AlertTriangle className="h-4 w-4 text-copper-600" />
            <h2 className="font-display font-bold text-lg text-zinc-950">
              {locale === "fr" ? "Alertes de stock" : "Low stock alerts"}
            </h2>
          </div>
          <div className="max-h-64 overflow-y-auto pr-2 space-y-2">
            {stats.lowStockVariants.length > 0 ? (
              stats.lowStockVariants.map((v) => (
                <div
                  key={v.id}
                  className="flex items-center justify-between rounded-xl bg-zinc-50 px-3 py-2.5 text-xs sm:text-sm"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-zinc-950 truncate">{v.sku}</p>
                    <p className="text-[10px] text-zinc-600 truncate">
                      {v.size} • {v.material}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        v.stock === 0
                          ? "bg-red-100 text-red-700"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      Stock : {v.stock}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRestock(v.id, v.sku)}
                      className="rounded-lg bg-zinc-950 px-2.5 py-1 text-[10px] font-bold text-white hover:bg-copper-600 transition"
                    >
                      +15
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-xs text-zinc-500 text-center py-4">
                {locale === "fr" ? "Aucune alerte de stock." : "No low stock alerts."}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
