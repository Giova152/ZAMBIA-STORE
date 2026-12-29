import type { PromoCode } from "@/types/store";

export const MIN_PROMO_DISCOUNT_PERCENT = 1;
export const MAX_PROMO_DISCOUNT_PERCENT = 98;

export function normalizePromoCode(value: unknown): string {
  return typeof value === "string" ? value.trim().toUpperCase() : "";
}

export function clampPromoDiscountPercent(value: number): number {
  if (!Number.isFinite(value)) return MIN_PROMO_DISCOUNT_PERCENT;
  const rounded = Math.round(value);
  return Math.min(
    MAX_PROMO_DISCOUNT_PERCENT,
    Math.max(MIN_PROMO_DISCOUNT_PERCENT, rounded)
  );
}

export function findActivePromoCode(
  promoCodes: PromoCode[] | undefined,
  code: string | undefined
): PromoCode | undefined {
  const normalized = normalizePromoCode(code);
  if (!normalized) return undefined;
  return (promoCodes || []).find(
    (promo) => promo.active && normalizePromoCode(promo.code) === normalized
  );
}

export function calculatePromoDiscountCents(
  subtotalCents: number,
  discountPercent: number | null | undefined
): number {
  if (!Number.isFinite(subtotalCents) || subtotalCents <= 0) return 0;
  const percent = Number(discountPercent);
  if (!Number.isFinite(percent) || percent <= 0) return 0;
  const safePercent = Math.min(
    MAX_PROMO_DISCOUNT_PERCENT,
    Math.max(MIN_PROMO_DISCOUNT_PERCENT, percent)
  );
  return Math.round((subtotalCents * safePercent) / 100);
}
