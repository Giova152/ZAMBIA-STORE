import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

function read(rel) {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf-8");
}

test("promo codes support discounts up to 98 percent", () => {
  const promo = read("src/lib/promo-codes.ts");
  assert.match(promo, /MAX_PROMO_DISCOUNT_PERCENT = 98/);
  assert.match(promo, /MIN_PROMO_DISCOUNT_PERCENT = 1/);
  assert.match(promo, /export function findActivePromoCode\(/);
  assert.match(promo, /export function calculatePromoDiscountCents\(/);

  const adminApi = read("src/app/api/admin/route.ts");
  assert.match(adminApi, /\.max\(MAX_PROMO_DISCOUNT_PERCENT\)/);
  assert.doesNotMatch(adminApi, /discountPercent:[\s\S]{0,80}\.max\(80\)/);

  const settingsUi = read("src/components/admin/AdminSettings.tsx");
  assert.match(settingsUi, /max=\{MAX_PROMO_DISCOUNT_PERCENT\}/);
  assert.match(settingsUi, /MAX_PROMO_DISCOUNT_PERCENT/);
  assert.doesNotMatch(settingsUi, /max=\{80\}/);
  assert.doesNotMatch(settingsUi, /entre 1 et 80/);
});

test("cart, checkout and order creation resolve promo codes from settings", () => {
  const cart = read("src/app/panier/page.tsx");
  assert.match(cart, /findActivePromoCode\(settings\.promoCodes/);
  assert.match(cart, /calculatePromoDiscountCents\(/);
  assert.match(cart, /Code promo invalide ou inactif/);

  const checkout = read("src/app/commande/page.tsx");
  assert.match(checkout, /findActivePromoCode\(settings\.promoCodes/);
  assert.match(checkout, /calculatePromoDiscountCents\(/);

  const ordersApi = read("src/app/api/orders/route.ts");
  assert.match(ordersApi, /findActivePromoCode\(store\.settings\.promoCodes/);
  assert.match(ordersApi, /calculatePromoDiscountCents\(/);

  const retargeting = read("src/components/CartRetargetingBanner.tsx");
  assert.match(retargeting, /promoDiscountPercent/);
  assert.doesNotMatch(retargeting, /-10 % sur votre commande/);

  const email = read("src/lib/email.ts");
  assert.match(email, /promoDiscountPercent = 10/);
  assert.match(email, /safePercent/);
});
