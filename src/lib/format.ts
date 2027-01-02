import { GarmentStyle, Locale, OrderStatus, TicketStatus } from "@/types/store";

const LOCALE_INTL: Record<Locale, string> = {
  fr: "fr-FR",
  en: "en-US",
  es: "es-ES",
  pt: "pt-PT",
};

export const STRIPE_MIN_AMOUNT_CENTS = 50;
export const EUR_TO_XOF_RATE = 655.957;

export function getStripeChargeCents(amountCents: number): number {
  return Math.max(STRIPE_MIN_AMOUNT_CENTS, Math.round(amountCents));
}

export function centsToFcfa(cents: number): number {
  if (!Number.isFinite(cents) || cents <= 0) return 0;
  const raw = (cents / 100) * EUR_TO_XOF_RATE;
  const rounded = Math.round(raw / 5) * 5;
  return Math.max(5, rounded);
}

export function fcfaToCents(fcfa: number): number {
  if (!Number.isFinite(fcfa) || fcfa <= 0) return 0;
  return Math.round((fcfa / EUR_TO_XOF_RATE) * 100);
}

export function formatPrice(cents: number, _locale: Locale = "fr"): string {
  const fcfa = centsToFcfa(cents);
  const formatted = new Intl.NumberFormat("fr-FR")
    .format(fcfa)
    .replace(/[\u00A0\u202F]/g, " ");
  return `${formatted} FCFA`;
}

export function formatDate(iso: string, locale: Locale = "fr"): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat(LOCALE_INTL[locale] || "fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export function getStyleLabel(style: GarmentStyle, locale: Locale = "fr"): string {
  const map: Record<GarmentStyle, Record<Locale, string>> = {
    col_rond: { fr: "Col rond", en: "Crew neck", es: "Cuello redondo", pt: "Gola redonda" },
    col_v: { fr: "Col V", en: "V-neck", es: "Cuello en V", pt: "Gola em V" },
    oversize: { fr: "Oversize", en: "Oversize", es: "Oversize", pt: "Oversize" },
    polo: { fr: "Polo", en: "Polo", es: "Polo", pt: "Polo" },
  };
  return map[style][locale] || map[style].en;
}

export function getOrderStatusLabel(status: OrderStatus, locale: Locale = "fr"): string {
  const map: Record<OrderStatus, Record<Locale, string>> = {
    brouillon: { fr: "Brouillon", en: "Draft", es: "Borrador", pt: "Rascunho" },
    en_attente_paiement: {
      fr: "En attente de paiement",
      en: "Awaiting payment",
      es: "Pendiente de pago",
      pt: "Aguardando pagamento",
    },
    payee: { fr: "Payée", en: "Paid", es: "Pagado", pt: "Pago" },
    en_preparation: {
      fr: "En préparation",
      en: "In preparation",
      es: "En preparación",
      pt: "Em preparação",
    },
    expediee: { fr: "Expédiée", en: "Shipped", es: "Enviado", pt: "Enviado" },
    livree: { fr: "Livrée", en: "Delivered", es: "Entregado", pt: "Entregue" },
    annulee: { fr: "Annulée", en: "Cancelled", es: "Cancelado", pt: "Cancelado" },
    remboursee: { fr: "Remboursée", en: "Refunded", es: "Reembolsado", pt: "Reembolsado" },
  };
  return map[status][locale] || map[status].en;
}

export function getTicketStatusLabel(status: TicketStatus, locale: Locale = "fr"): string {
  const map: Record<TicketStatus, Record<Locale, string>> = {
    nouveau: { fr: "Nouveau", en: "New", es: "Nuevo", pt: "Novo" },
    en_cours: { fr: "En cours", en: "In progress", es: "En curso", pt: "Em andamento" },
    reponse_envoyee: {
      fr: "Réponse envoyée",
      en: "Reply sent",
      es: "Respuesta enviada",
      pt: "Resposta enviada",
    },
    cloture: { fr: "Clôturé", en: "Closed", es: "Cerrado", pt: "Fechado" },
  };
  return map[status][locale] || map[status].en;
}

export function calculateShippingCents(subtotalCents: number): number {
  if (subtotalCents === 0) return 0;
  return subtotalCents >= 8000 ? 0 : 490;
}

export function calculateDiscountCents(subtotalCents: number, promoCode?: string): number {
  const code = (promoCode || "").trim().toUpperCase();
  if (code === "ZAMBIA10") return Math.round(subtotalCents * 0.1);
  if (code === "ATELIER15") return Math.round(subtotalCents * 0.15);
  return 0;
}
