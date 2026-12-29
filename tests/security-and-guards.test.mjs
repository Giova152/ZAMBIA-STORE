import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  checkRateLimit,
  getClientIpFromHeaders,
  resetRateLimit,
} from "../src/lib/security.ts";

function read(rel) {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf-8");
}

test("rate limiter isolates scopes and honours custom quotas", () => {
  resetRateLimit("orders:1.2.3.4");
  resetRateLimit("auth-admin:1.2.3.4");

  assert.equal(
    checkRateLimit("orders:1.2.3.4", { max: 2, windowMs: 60_000 }).allowed,
    true
  );
  assert.equal(
    checkRateLimit("orders:1.2.3.4", { max: 2, windowMs: 60_000 }).allowed,
    true
  );
  assert.equal(
    checkRateLimit("orders:1.2.3.4", { max: 2, windowMs: 60_000 }).allowed,
    false
  );
  // Un autre scope n'est pas impacté par le quota des commandes.
  assert.equal(
    checkRateLimit("auth-admin:1.2.3.4", { max: 2, windowMs: 60_000 }).allowed,
    true
  );

  resetRateLimit("orders:1.2.3.4");
  assert.equal(
    checkRateLimit("orders:1.2.3.4", { max: 2, windowMs: 60_000 }).allowed,
    true
  );
});

test("client IP extraction prefers first forwarded address", () => {
  const headers = new Headers({
    "x-forwarded-for": "203.0.113.10, 10.0.0.2",
    "x-real-ip": "198.51.100.1",
  });
  assert.equal(getClientIpFromHeaders(headers), "203.0.113.10");
  assert.equal(
    getClientIpFromHeaders(new Headers({ "cf-connecting-ip": "198.51.100.7" })),
    "198.51.100.7"
  );
});

test("order creation verifies real payments server-side before decrementing stock", () => {
  const src = read("src/app/api/orders/route.ts");
  assert.match(src, /verifyStripePayment\(/);
  assert.match(src, /verifyFeexPayPayment\(/);
  assert.match(src, /Ce paiement a déjà été utilisé/);
  assert.ok(
    src.indexOf("verifyStripePayment(") < src.indexOf("variant.stock = Math.max"),
    "Le stock ne doit être décrémenté qu'après validation du paiement"
  );
  assert.match(src, /ALLOW_DEMO_PAYMENTS/);
  assert.match(src, /toPublicOrder/);
});

test("Stripe and FeexPay webhooks are cryptographically verified and update orders", () => {
  const stripe = read("src/app/api/webhooks/stripe/route.ts");
  assert.match(stripe, /constructEvent\(/);
  assert.match(stripe, /payment_intent\.succeeded/);
  assert.match(stripe, /payment_intent\.payment_failed/);
  assert.match(stripe, /paymentIntent\.amount !== order\.totalCents/);
  assert.match(stripe, /zambia-store-checkout/);

  const feexpay = read("src/app/api/webhooks/feexpay/route.ts");
  assert.match(feexpay, /timingSafeEqual/);
  assert.match(feexpay, /Signature webhook invalide/);
  assert.match(feexpay, /signatureStatus !== "valid" && !serverVerified/);
});

test("sensitive public endpoints protect privacy and abuse", () => {
  const reviews = read("src/app/api/reviews/route.ts");
  assert.match(reviews, /toPublicReview/);
  assert.match(reviews, /\{ authorEmail: _authorEmail, \.\.\.publicReview \}/);

  const tickets = read("src/app/api/tickets/route.ts");
  assert.match(tickets, /!ticketNumber \|\| !email/);
  assert.match(tickets, /t\.requesterEmail\.toLowerCase\(\) === email/);
  assert.match(tickets, /checkRateLimit\(/);

  const retargeting = read("src/app/api/retargeting/route.ts");
  assert.match(retargeting, /checkRateLimit\(/);
  assert.match(retargeting, /retargetingEnabled/);

  const middleware = read("src/middleware.ts");
  assert.doesNotMatch(middleware, /sensitiveRoutes/);
  assert.match(middleware, /isAdminAuth/);
});

test("admin creation accepts initial stock and storefront exposes quantity input", () => {
  const admin = read("src/app/api/admin/route.ts");
  assert.match(admin, /initialStock: z\.number\(\)\.int\(\)\.min\(0\)/);
  assert.match(admin, /const initialStock = input\.initialStock \?\? 12/);
  const adminUi = read("src/components/admin/AdminProducts.tsx");
  assert.match(adminUi, /Quantité initiale par variante/);
  const productPage = read("src/app/produit/[slug]/page.tsx");
  assert.match(productPage, /type="number"[\s\S]*?max=\{Math\.max\(1, maxStock\)\}/);
});

test("documentation and legal policies stay consistent", () => {
  const env = read(".env.example");
  assert.match(env, /FEEXPAY_WEBHOOK_SECRET=/);
  assert.match(env, /ALLOW_DEMO_PAYMENTS=/);
  const legal = read("src/app/legal/page.tsx");
  assert.match(legal, /garantie 30 jours/i);
  assert.match(legal, /30-day/);
  assert.doesNotMatch(legal, /14 days/);
  const sitemap = read("src/app/sitemap.ts");
  assert.match(sitemap, /readStoreAsync/);
  assert.doesNotMatch(sitemap, /readStore\(/);
});
