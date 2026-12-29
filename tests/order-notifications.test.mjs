import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

function read(rel) {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf-8");
}

test("admin recipient resolution merges ADMIN_EMAIL and support email", () => {
  const email = read("src/lib/email.ts");
  assert.match(email, /export function getAdminNotificationRecipients\(/);
  assert.match(email, /process\.env\.ADMIN_EMAIL/);
  assert.match(email, /new Set<string>\(\)/);
  assert.match(email, /unique\.add\(email\)/);
  assert.match(email, /results\.some\(\(r\) => r\.result\.ok\)/);
});

test("order emails cover new sale, delivered and cancelled alerts for admin", () => {
  const email = read("src/lib/email.ts");
  assert.match(email, /export async function sendAdminOrderNotificationEmail\(/);
  assert.match(email, /export async function sendOrderStatusChangeEmails\(/);
  assert.match(email, /\[Nouvelle vente\]/);
  assert.match(email, /\[Nouvelle commande\]/);
  assert.match(email, /\[Vente confirmée\]/);
  assert.match(email, /\[Commande livrée\]/);
  assert.match(email, /\[Commande annulée\]/);
  assert.match(email, /\[Commande remboursée\]/);
  assert.match(email, /\[Nouvelle commande en attente|Nouvelle order|Nouvelle commande/);
  assert.match(email, /votre commande est marquée comme livrée/i);
  assert.match(email, /a été annulée/);
  assert.match(email, /escapeHtml\(order\.customerName\)/);
});

test("admin can diagnose email configuration and send a test email", () => {
  const email = read("src/lib/email.ts");
  assert.match(email, /export function getEmailConfigStatus\(/);
  assert.match(email, /export async function sendEmailConfigurationTest\(/);
  assert.match(email, /RESEND_API_KEY/);
  assert.match(email, /EMAIL_FROM/);
  assert.match(email, /onboarding@resend\\.dev/);

  const adminRoute = read("src/app/api/admin/route.ts");
  assert.match(adminRoute, /action: z\.literal\("send_test_email"\)/);
  assert.match(adminRoute, /emailConfig: getEmailConfigStatus\(store\.settings\.supportEmail\)/);
  assert.match(adminRoute, /sendEmailConfigurationTest\(/);

  const settingsUi = read("src/components/admin/AdminSettings.tsx");
  assert.match(settingsUi, /Notifications e-mail \(Resend\)/);
  assert.match(settingsUi, /Envoyer un e-mail de test/);
  assert.match(settingsUi, /Variables manquantes sur Vercel/);

  const ordersUi = read("src/components/admin/AdminOrders.tsx");
  assert.match(ordersUi, /E-mails transactionnels non configurés/);
});

test("routes trigger admin notifications on creation, status updates and webhooks", () => {
  const ordersRoute = read("src/app/api/orders/route.ts");
  assert.match(ordersRoute, /sendOrderConfirmationEmails\(/);
  assert.match(ordersRoute, /store\.settings\.supportEmail/);

  const adminRoute = read("src/app/api/admin/route.ts");
  assert.match(adminRoute, /sendOrderStatusChangeEmails\(/);
  assert.match(adminRoute, /emailSent,/);
  assert.match(adminRoute, /adminEmailSent,/);
  assert.match(adminRoute, /emailError,/);

  for (const webhook of [
    "src/app/api/webhooks/stripe/route.ts",
    "src/app/api/webhooks/feexpay/route.ts",
  ]) {
    const src = read(webhook);
    assert.match(src, /sendOrderStatusChangeEmails\(/);
  }

  const adminOrders = read("src/components/admin/AdminOrders.tsx");
  assert.match(adminOrders, /E-mail envoyé au client/);
  assert.match(adminOrders, /E-mail client non envoyé/);
});
