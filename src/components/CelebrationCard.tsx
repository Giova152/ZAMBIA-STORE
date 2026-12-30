"use client";

import React from "react";
import {
  Award,
  CheckCircle2,
  Gem,
  Gift,
  Heart,
  PackageCheck,
  ShieldCheck,
} from "lucide-react";
import {
  CelebrationIcon,
  getCelebrationTheme,
} from "@/lib/celebration";
import { formatDate, formatPrice, getOrderStatusLabel } from "@/lib/format";
import type { Locale, Order } from "@/types/store";

interface CelebrationCardProps {
  order: Order;
  locale: Locale;
  className?: string;
}

const ICONS: Record<CelebrationIcon, React.ComponentType<{ className?: string }>> = {
  package: PackageCheck,
  gift: Gift,
  award: Award,
  gem: Gem,
  heart: Heart,
  check: CheckCircle2,
};

const GENERIC_COPY: Record<
  Locale,
  {
    eyebrow: string;
    noteLabel: string;
    refLabel: string;
    dateLabel: string;
    destinationLabel: string;
    totalLabel: string;
    statusLabel: string;
    guaranteeLabel: string;
    guaranteeValue: string;
    atelierLabel: string;
    atelierValue: string;
    thankYou: string;
  }
> = {
  fr: {
    eyebrow: "ZAMBIA STORE · Confirmation officielle",
    noteLabel: "Note client",
    refLabel: "Référence",
    dateLabel: "Date",
    destinationLabel: "Destination",
    totalLabel: "Total réglé",
    statusLabel: "Statut",
    guaranteeLabel: "Garantie",
    guaranteeValue: "30 jours satisfait ou remboursé",
    atelierLabel: "Préparation",
    atelierValue: "Contrôle qualité & expédition soignée",
    thankYou: "Merci pour votre confiance",
  },
  en: {
    eyebrow: "ZAMBIA STORE · Official confirmation",
    noteLabel: "Customer note",
    refLabel: "Reference",
    dateLabel: "Date",
    destinationLabel: "Destination",
    totalLabel: "Total paid",
    statusLabel: "Status",
    guaranteeLabel: "Guarantee",
    guaranteeValue: "30-day money-back guarantee",
    atelierLabel: "Fulfillment",
    atelierValue: "Quality check & careful dispatch",
    thankYou: "Thank you for your trust",
  },
  es: {
    eyebrow: "ZAMBIA STORE · Confirmación oficial",
    noteLabel: "Nota del cliente",
    refLabel: "Referencia",
    dateLabel: "Fecha",
    destinationLabel: "Destino",
    totalLabel: "Total pagado",
    statusLabel: "Estado",
    guaranteeLabel: "Garantía",
    guaranteeValue: "30 días de garantía de devolución",
    atelierLabel: "Preparación",
    atelierValue: "Control de calidad y envío cuidado",
    thankYou: "Gracias por su confianza",
  },
  pt: {
    eyebrow: "ZAMBIA STORE · Confirmação oficial",
    noteLabel: "Nota do cliente",
    refLabel: "Referência",
    dateLabel: "Data",
    destinationLabel: "Destino",
    totalLabel: "Total pago",
    statusLabel: "Estado",
    guaranteeLabel: "Garantia",
    guaranteeValue: "30 dias satisfeito ou reembolsado",
    atelierLabel: "Preparação",
    atelierValue: "Controlo de qualidade e envio cuidado",
    thankYou: "Obrigado pela sua confiança",
  },
};

export function CelebrationCard({ order, locale, className = "" }: CelebrationCardProps) {
  const theme = getCelebrationTheme(order, locale);
  const copy = GENERIC_COPY[locale] || GENERIC_COPY.en;
  const Icon = ICONS[theme.icon] || CheckCircle2;
  const note = order.consumerAnswer?.note?.trim();
  const firstName = order.customerName.trim().split(/\s+/)[0] || order.customerName;
  const destination = [order.shippingAddress?.city, order.shippingAddress?.country]
    .filter(Boolean)
    .join(", ");

  return (
    <section
      className={`relative overflow-hidden rounded-2xl border border-zinc-800/80 bg-zinc-950 bg-gradient-to-br ${theme.gradient} p-6 text-white shadow-[0_24px_60px_-28px_rgba(9,9,11,0.7)] sm:p-8 ${className}`}
      aria-labelledby="celebration-card-title"
    >
      {/* Liseré supérieur discret aux couleurs de l'atelier */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r ${theme.accent}`}
      />

      <div className="relative grid gap-6 lg:grid-cols-[minmax(0,1fr)_270px] lg:items-stretch">
        <div className="min-w-0 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-zinc-400">
                {copy.eyebrow}
              </span>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold ${theme.badge}`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                {getOrderStatusLabel(order.status, locale)}
              </span>
            </div>

            <div className="mt-5 flex items-start gap-4">
              <div
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.06] ${theme.iconClass}`}
              >
                <Icon className="h-6 w-6" />
              </div>
              <div className="min-w-0">
                <h1
                  id="celebration-card-title"
                  className="font-display text-2xl font-bold leading-snug tracking-tight text-white sm:text-[1.85rem]"
                >
                  {theme.title}
                </h1>
                <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-zinc-300">
                  {theme.body}
                </p>
              </div>
            </div>

            {note && (
              <figure className="mt-5 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3">
                <figcaption className="text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-400">
                  {copy.noteLabel}
                </figcaption>
                <blockquote className="mt-1 text-sm italic leading-relaxed text-zinc-200">
                  « {note} »
                </blockquote>
              </figure>
            )}
          </div>

          {/* Barre de récapitulatif factuel */}
          <div className="mt-6 grid grid-cols-2 gap-3 border-t border-white/10 pt-5 sm:grid-cols-4">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                {copy.refLabel}
              </p>
              <p className="mt-0.5 font-mono text-xs font-bold text-white">{order.reference}</p>
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                {copy.dateLabel}
              </p>
              <p className="mt-0.5 text-xs font-medium text-zinc-200">
                {formatDate(order.createdAt, locale)}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                {copy.destinationLabel}
              </p>
              <p className="mt-0.5 truncate text-xs font-medium text-zinc-200">
                {destination || "—"}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                {copy.totalLabel}
              </p>
              <p className="mt-0.5 text-xs font-bold text-white">
                {formatPrice(order.totalCents, locale)}
              </p>
            </div>
          </div>
        </div>

        {/* Panneau latéral Atelier sobre et réaliste */}
        <aside className="flex flex-col justify-between rounded-xl border border-white/10 bg-white/[0.04] p-4 sm:p-5">
          <div className="space-y-3.5">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <span className="font-display text-sm font-bold tracking-[0.16em] text-white">
                ZAMBIA STORE
              </span>
              <ShieldCheck className={`h-4 w-4 ${theme.iconClass}`} />
            </div>

            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                {copy.atelierLabel}
              </p>
              <p className="mt-0.5 text-xs font-medium text-zinc-200">{copy.atelierValue}</p>
            </div>

            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                {theme.tipTitle}
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-zinc-300">{theme.tip}</p>
            </div>
          </div>

          <div className="mt-4 border-t border-white/10 pt-3">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
              {copy.guaranteeLabel}
            </p>
            <p className="mt-0.5 text-xs font-semibold text-zinc-100">{copy.guaranteeValue}</p>
            <p className="mt-2 text-[11px] text-zinc-400">
              {firstName ? `${copy.thankYou}, ${firstName}.` : copy.thankYou}
            </p>
          </div>
        </aside>
      </div>
    </section>
  );
}
