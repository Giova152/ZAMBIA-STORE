"use client";

import React from "react";
import {
  Award,
  CheckCircle2,
  Gem,
  Gift,
  Heart,
  Lightbulb,
  Sparkles,
} from "lucide-react";
import {
  CelebrationIcon,
  getCelebrationTheme,
} from "@/lib/celebration";
import { formatDate, getOrderStatusLabel } from "@/lib/format";
import type { Locale, Order } from "@/types/store";

interface CelebrationCardProps {
  order: Order;
  locale: Locale;
  className?: string;
}

const ICONS: Record<CelebrationIcon, React.ComponentType<{ className?: string }>> = {
  sparkles: Sparkles,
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
    orderLabel: string;
    thankYou: string;
    sealTop: string;
    sealBottom: string;
  }
> = {
  fr: {
    eyebrow: "Carte de félicitations",
    noteLabel: "Votre besoin exprimé",
    orderLabel: "Commande",
    thankYou: "Merci pour votre confiance",
    sealTop: "Merci",
    sealBottom: "Atelier",
  },
  en: {
    eyebrow: "Congratulations card",
    noteLabel: "What you told us",
    orderLabel: "Order",
    thankYou: "Thank you for your trust",
    sealTop: "Thank you",
    sealBottom: "Atelier",
  },
  es: {
    eyebrow: "Tarjeta de felicitación",
    noteLabel: "Su necesidad expresada",
    orderLabel: "Pedido",
    thankYou: "Gracias por su confianza",
    sealTop: "Gracias",
    sealBottom: "Atelier",
  },
  pt: {
    eyebrow: "Cartão de felicitações",
    noteLabel: "A sua necessidade expressa",
    orderLabel: "Encomenda",
    thankYou: "Obrigado pela sua confiança",
    sealTop: "Obrigado",
    sealBottom: "Atelier",
  },
};

export function CelebrationCard({ order, locale, className = "" }: CelebrationCardProps) {
  const theme = getCelebrationTheme(order, locale);
  const copy = GENERIC_COPY[locale] || GENERIC_COPY.en;
  const Icon = ICONS[theme.icon] || CheckCircle2;
  const note = order.consumerAnswer?.note?.trim();
  const firstName = order.customerName.trim().split(/\s+/)[0] || order.customerName;

  return (
    <section
      className={`relative isolate overflow-hidden rounded-[28px] bg-zinc-950 bg-gradient-to-br ${theme.gradient} p-6 text-white shadow-[0_28px_70px_-32px_rgba(9,9,11,0.65)] sm:p-9 ${className}`}
      aria-labelledby="celebration-card-title"
    >
      {/* Halos & texture décoratifs */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -right-24 -top-28 h-80 w-80 rounded-full blur-3xl ${theme.glow}`}
      />
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -bottom-36 -left-20 h-80 w-80 rounded-full bg-gradient-to-tr ${theme.seal} blur-2xl`}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.14]"
        style={{
          backgroundImage:
            "radial-gradient(circle at 1px 1px, rgba(255,255,255,0.55) 1px, transparent 0)",
          backgroundSize: "22px 22px",
        }}
      />

      {/* Éclats décoratifs animés */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <Sparkles className="celebrate-float absolute right-10 top-8 h-5 w-5 text-white/25" />
        <Sparkles className="celebrate-float-slow absolute right-32 top-24 h-3.5 w-3.5 text-white/20" />
        <Sparkles className="celebrate-float-slow absolute bottom-10 right-1/3 h-4 w-4 text-white/15" />
      </div>

      <div className="relative grid gap-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-start">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-white/85 backdrop-blur-sm">
              <Sparkles className="h-3 w-3" />
              {copy.eyebrow}
            </span>
            <span
              className={`inline-flex items-center rounded-full border px-3 py-1 text-[11px] font-semibold backdrop-blur-sm ${theme.badge}`}
            >
              {theme.motifLabel}
            </span>
          </div>

          <div className="mt-5 flex items-start gap-4">
            <div
              className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-white/10 shadow-inner backdrop-blur-sm ${theme.iconClass}`}
            >
              <Icon className="h-7 w-7" />
            </div>
            <div className="min-w-0">
              <h1
                id="celebration-card-title"
                className="font-display text-2xl font-bold leading-tight tracking-tight sm:text-[2rem]"
              >
                {theme.title}
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/80">
                {theme.body}
              </p>
            </div>
          </div>

          <div
            aria-hidden="true"
            className={`mt-6 h-px w-full rounded-full bg-gradient-to-r ${theme.accent} opacity-70`}
          />

          {note && (
            <figure className="mt-5 rounded-2xl border border-white/10 bg-black/20 px-4 py-3.5 backdrop-blur-sm">
              <figcaption className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/55">
                {copy.noteLabel}
              </figcaption>
              <blockquote className="mt-1 text-sm italic leading-relaxed text-white/90">
                « {note} »
              </blockquote>
            </figure>
          )}

          <div className="mt-5 flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.07] px-4 py-3.5 backdrop-blur-sm">
            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/10 text-copper-100">
              <Lightbulb className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-white/65">
                {theme.tipTitle}
              </p>
              <p className="mt-1 text-sm leading-relaxed text-white/85">{theme.tip}</p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 font-semibold text-white">
              <CheckCircle2 className="h-3.5 w-3.5 text-white/80" />
              <span className="font-mono">{order.reference}</span>
            </span>
            <span className="rounded-full border border-white/10 bg-white/[0.06] px-3 py-1 text-white/80">
              {getOrderStatusLabel(order.status, locale)}
            </span>
            <span className="text-white/55">{formatDate(order.createdAt, locale)}</span>
            <span className="text-white/70">
              {firstName ? `${copy.thankYou}, ${firstName}.` : copy.thankYou}
            </span>
          </div>
        </div>

        {/* Sceau décoratif */}
        <div className="hidden lg:flex lg:flex-col lg:items-center lg:justify-center">
          <div className="relative flex h-36 w-36 items-center justify-center rounded-full border border-white/20 bg-white/[0.06] backdrop-blur-sm">
            <div className="absolute inset-2 rounded-full border border-dashed border-white/25" />
            <div className="flex flex-col items-center text-center">
              <Sparkles className={`h-4 w-4 ${theme.iconClass}`} />
              <span className="mt-1 font-display text-2xl font-bold leading-none tracking-tight">
                ZS
              </span>
              <span className="mt-2 text-[10px] font-bold uppercase tracking-[0.2em] text-white/65">
                {copy.sealTop}
              </span>
              <span className="text-[10px] uppercase tracking-[0.2em] text-white/45">
                {copy.sealBottom}
              </span>
            </div>
          </div>
          <p className="mt-4 max-w-[9rem] text-center text-[11px] leading-relaxed text-white/50">
            {copy.orderLabel} · {order.reference}
          </p>
        </div>
      </div>
    </section>
  );
}
