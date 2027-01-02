"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Clock, Package, Search } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { formatDate, formatPrice, getOrderStatusLabel } from "@/lib/format";
import { useCurrentYear } from "@/lib/year";
import { Order } from "@/types/store";

function TrackingContent() {
  const searchParams = useSearchParams();
  const tokenParam = searchParams.get("token") || "";
  const { locale } = useStore();
  const year = useCurrentYear();

  const [reference, setReference] = useState("");
  const [email, setEmail] = useState("");
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const fetchByToken = async (tok: string) => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/orders?token=${encodeURIComponent(tok)}`);
      const data = await res.json();
      if (!res.ok) {
        setOrder(null);
        setError(data.error || "Commande introuvable.");
      } else {
        setOrder(data.order);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (tokenParam) {
      fetchByToken(tokenParam);
    }
  }, [tokenParam]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch(
        `/api/orders?reference=${encodeURIComponent(reference)}&email=${encodeURIComponent(email)}`
      );
      const data = await res.json();
      if (!res.ok) {
        setOrder(null);
        setError(data.error || "Commande introuvable.");
      } else {
        setOrder(data.order);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <span className="inline-flex items-center gap-2 rounded-full bg-[#FDECE6] px-3.5 py-1.5 text-xs font-semibold text-copper-700">
        <span className="h-1.5 w-1.5 rounded-full bg-copper-600" />
        {locale === "fr" ? "Suivi temps réel" : "Live tracking"}
      </span>
      <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-zinc-950 sm:text-4xl">
        {locale === "fr" ? "Suivi de commande" : "Order Tracking"}
      </h1>
      <p className="mt-1.5 text-sm text-zinc-600">
        {locale === "fr"
          ? "Consultez les étapes de traitement de votre commande via votre lien sécurisé ou votre référence + e-mail."
          : "Track your order milestones using your secure link or order reference + email."}
      </p>

      <form onSubmit={handleSearch} className="card-surface mt-6 grid gap-3 p-5 sm:grid-cols-3">
        <div>
          <label className="text-xs font-semibold text-obsidian-800">
            {locale === "fr" ? "Référence commande" : "Order reference"}
          </label>
          <input
            required
            type="text"
            value={reference}
            onChange={(e) => setReference(e.target.value)}
            placeholder={`ZMB-${year}-1042`}
            className="input-field mt-1"
          />
        </div>
        <div>
          <label className="text-xs font-semibold text-obsidian-800">E-mail</label>
          <input
            required
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="vous@exemple.com"
            className="input-field mt-1"
          />
        </div>
        <div className="flex items-end">
          <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
            <Search className="h-4 w-4" />
            {loading ? "..." : locale === "fr" ? "Consulter" : "Track"}
          </button>
        </div>
      </form>

      {error && (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {order && (
        <div className="card-surface mt-6 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sand-200 pb-4">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-copper-100 text-copper-700">
                <Package className="h-5 w-5" />
              </span>
              <div>
                <h2 className="font-display text-xl font-bold text-obsidian-900">
                  {order.reference}
                </h2>
                <p className="text-xs text-obsidian-700/70">
                  {formatDate(order.createdAt, locale)} • {formatPrice(order.totalCents, locale)}
                </p>
              </div>
            </div>
            <span className="rounded-full bg-emeraldBrand-100 px-3.5 py-1 text-xs font-bold text-emeraldBrand-800">
              {getOrderStatusLabel(order.status, locale)}
            </span>
          </div>

          {/* Timeline */}
          <ol className="mt-6 space-y-4">
            {order.timeline.map((step, idx) => (
              <li key={idx} className="flex items-start gap-3">
                {step.completed ? (
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emeraldBrand-700" />
                ) : (
                  <Clock className="mt-0.5 h-5 w-5 shrink-0 text-sand-300" />
                )}
                <div>
                  <p
                    className={`text-sm font-semibold ${
                      step.completed ? "text-obsidian-900" : "text-obsidian-700/50"
                    }`}
                  >
                    {step.label}
                  </p>
                  {step.date && (
                    <p className="text-xs text-obsidian-700/60">{formatDate(step.date, locale)}</p>
                  )}
                </div>
              </li>
            ))}
          </ol>

          <div className="mt-6 flex flex-wrap gap-3 border-t border-sand-200 pt-4 text-xs">
            <Link
              href={`/confirmation/${order.trackingToken}`}
              className="btn-secondary py-2 text-xs"
            >
              {locale === "fr" ? "Voir le reçu complet" : "View full receipt"}
            </Link>
            <Link href="/sav" className="btn-secondary py-2 text-xs">
              {locale === "fr" ? "Contacter le SAV pour cette commande" : "Contact support for this order"}
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

export default function TrackingPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-4xl px-4 py-12 text-sm">Chargement...</div>}>
      <TrackingContent />
    </Suspense>
  );
}
