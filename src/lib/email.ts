import nodemailer, { type Transporter } from "nodemailer";
import type { Order, SupportTicket } from "@/types/store";
import { formatPrice, getOrderStatusLabel } from "@/lib/format";

interface SendEmailParams {
  to: string | string[];
  subject: string;
  html: string;
  replyTo?: string;
}

export type EmailErrorCode =
  | "email_not_configured"
  | "email_provider_error"
  | "email_network_error";

export interface EmailSendResult {
  ok: boolean;
  code?: EmailErrorCode;
  error?: string;
}

function getSiteUrl(override?: string): string {
  const candidate =
    override?.trim() ||
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL.trim()}`
      : "") ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL.trim()}` : "") ||
    "https://zambia-store-one.vercel.app";
  return candidate.replace(/\/+$/, "");
}

function describeResendFailure(status: number, rawBody: string): string {
  let providerMessage = "";
  try {
    const parsed = JSON.parse(rawBody) as { message?: string; error?: string };
    providerMessage = parsed.message || parsed.error || "";
  } catch {
    // Réponse non JSON
  }
  const lower = `${providerMessage} ${rawBody}`.toLowerCase();

  if (status === 401 || status === 403) {
    return "Clé API Resend invalide ou non autorisée.";
  }
  if (lower.includes("testing emails") || lower.includes("onboarding@resend.dev")) {
    return "Avec l'adresse de test Resend, l'envoi n'est autorisé que vers l'e-mail du compte. Vérifiez un domaine et configurez EMAIL_FROM.";
  }
  if (
    lower.includes("not verified") ||
    (lower.includes("domain") && lower.includes("verify"))
  ) {
    return "Le domaine expéditeur n'est pas vérifié dans Resend.";
  }
  if (lower.includes("rate limit") || status === 429) {
    return "Limite d'envoi Resend atteinte. Réessayez dans quelques instants.";
  }
  if (lower.includes("from") && (lower.includes("invalid") || lower.includes("validation"))) {
    return "Adresse expéditeur invalide. Configurez EMAIL_FROM avec un domaine vérifié dans Resend.";
  }
  return "L'envoi de l'e-mail a échoué. Vérifiez la configuration Resend.";
}

let cachedGmailTransporter: Transporter | null = null;

function getGmailTransporter(): Transporter | null {
  const user = process.env.GMAIL_USER?.trim();
  const pass = process.env.GMAIL_APP_PASSWORD?.replace(/\s+/g, "").trim();
  if (!user || !pass) return null;

  if (!cachedGmailTransporter) {
    cachedGmailTransporter = nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      auth: { user, pass },
    });
  }
  return cachedGmailTransporter;
}

/**
 * Envoi d'e-mails transactionnels :
 * 1. Utilise Resend REST API si RESEND_API_KEY est présent.
 * 2. Sinon, utilise Gmail SMTP (nodemailer) si GMAIL_USER + GMAIL_APP_PASSWORD sont présents.
 */
export async function sendTransactionalEmail(
  params: SendEmailParams
): Promise<EmailSendResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const gmailUser = process.env.GMAIL_USER?.trim();
  const from =
    process.env.EMAIL_FROM?.trim() ||
    (gmailUser ? `ZAMBIA STORE <${gmailUser}>` : "ZAMBIA STORE <onboarding@resend.dev>");

  if (apiKey) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from,
          to: Array.isArray(params.to) ? params.to : [params.to],
          subject: params.subject,
          html: params.html,
          reply_to: params.replyTo,
        }),
      });

      if (!res.ok) {
        const errText = await res.text().catch(() => "");
        console.error("[Resend] Échec envoi e-mail:", res.status, errText.slice(0, 200));
        return {
          ok: false,
          code: "email_provider_error",
          error: describeResendFailure(res.status, errText),
        };
      }
      return { ok: true };
    } catch (err) {
      console.error("[Resend] Erreur réseau:", err);
      return {
        ok: false,
        code: "email_network_error",
        error: "Impossible de joindre le service d'e-mail. Réessayez dans quelques instants.",
      };
    }
  }

  const transporter = getGmailTransporter();
  if (!transporter) {
    return {
      ok: false,
      code: "email_not_configured",
      error:
        "Service e-mail non configuré : renseignez GMAIL_USER + GMAIL_APP_PASSWORD ou RESEND_API_KEY.",
    };
  }

  try {
    const rawList = Array.isArray(params.to) ? params.to : [params.to];
    const resolvedTo = gmailUser
      ? rawList.map((addr) => {
          const clean = addr.trim();
          if (clean.toLowerCase() === gmailUser.toLowerCase()) {
            const atIdx = clean.indexOf("@");
            if (atIdx > 0) {
              const local = clean.slice(0, atIdx);
              const domain = clean.slice(atIdx + 1).toLowerCase();
              if (
                (domain === "gmail.com" || domain === "googlemail.com") &&
                !local.includes("+")
              ) {
                return `${local}+zambia@${domain}`;
              }
            }
          }
          return clean;
        })
      : rawList;

    await transporter.sendMail({
      from,
      to: resolvedTo.join(", "),
      subject: params.subject,
      html: params.html,
      replyTo: params.replyTo,
    });
    return { ok: true };
  } catch (err) {
    console.error("[Gmail SMTP] Échec envoi e-mail:", err);
    return {
      ok: false,
      code: "email_provider_error",
      error: "L'envoi via Gmail SMTP a échoué. Vérifiez GMAIL_USER et GMAIL_APP_PASSWORD.",
    };
  }
}

function wrapEmailLayout(title: string, bodyHtml: string): string {
  return `
    <div style="font-family:Inter,system-ui,-apple-system,sans-serif;background:#f6f3ee;padding:32px 16px;color:#0a0a0b;">
      <div style="max-width:580px;margin:0 auto;background:#ffffff;border-radius:16px;border:1px solid #e4e4e7;overflow:hidden;">
        <div style="background:#0a0a0b;padding:20px 24px;color:#ffffff;">
          <div style="font-size:16px;font-weight:800;letter-spacing:0.2em;text-transform:uppercase;">ZAMBIA STORE</div>
          <div style="font-size:12px;color:#d4d4d8;margin-top:4px;">${title}</div>
        </div>
        <div style="padding:24px;font-size:14px;line-height:1.6;">
          ${bodyHtml}
        </div>
        <div style="background:#fafafa;border-top:1px solid #f4f4f5;padding:16px 24px;font-size:11px;color:#71717a;">
          ZAMBIA STORE — Maison textile &amp; personnalisation. Aucune donnée bancaire n'est stockée.
        </div>
      </div>
    </div>
  `;
}

const SIMPLE_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const PLACEHOLDER_ADMIN_EMAILS = new Set([
  "sav@zambia-store.com",
  "admin@zambia-store.com",
  "contenu@zambia-store.com",
  "client@zambia-store.com",
]);

function isDeliverableAdminEmail(email: string): boolean {
  if (!email || !SIMPLE_EMAIL_RE.test(email)) return false;
  if (PLACEHOLDER_ADMIN_EMAILS.has(email)) return false;
  if (email.endsWith("@zambia-store.demo")) return false;
  return true;
}

export interface AdminEmailReport {
  ok: boolean;
  recipients: string[];
  errors: string[];
}

export interface OrderEmailReport {
  customer: EmailSendResult;
  admin: AdminEmailReport;
}

/**
 * Destinataires des notifications back-office :
 * ADMIN_EMAIL (prioritaire) + adresses explicitement fournies (ex. e-mail support réglé dans l'admin).
 */
export function getAdminNotificationRecipients(
  explicit?: string | string[]
): string[] {
  const extras = Array.isArray(explicit) ? explicit : explicit ? [explicit] : [];
  const candidates = [
    process.env.ADMIN_EMAIL || "",
    process.env.GMAIL_USER || "",
    ...extras,
  ];
  const unique = new Set<string>();
  for (const candidate of candidates) {
    const email = candidate.trim().toLowerCase();
    if (isDeliverableAdminEmail(email)) {
      unique.add(email);
    }
  }
  return Array.from(unique);
}

export interface EmailConfigStatus {
  configured: boolean;
  from: string;
  usingTestSender: boolean;
  missing: string[];
  adminRecipients: string[];
  siteUrl: string;
}

/** État lisible (sans divulguer de clé) de la configuration e-mail transactionnelle. */
export function getEmailConfigStatus(
  explicitAdminEmails?: string | string[]
): EmailConfigStatus {
  const apiKey = process.env.RESEND_API_KEY?.trim() || "";
  const gmailUser = process.env.GMAIL_USER?.trim() || "";
  const gmailPass = process.env.GMAIL_APP_PASSWORD?.replace(/\s+/g, "").trim() || "";
  const hasGmail = Boolean(gmailUser && gmailPass);

  const rawFrom = process.env.EMAIL_FROM?.trim() || "";
  const from =
    rawFrom ||
    (hasGmail ? `ZAMBIA STORE <${gmailUser}>` : "ZAMBIA STORE <onboarding@resend.dev>");
  const usingTestSender = !hasGmail && (!rawFrom || /onboarding@resend\.dev/i.test(rawFrom));
  const missing: string[] = [];
  if (!apiKey && !hasGmail) missing.push("RESEND_API_KEY ou GMAIL_USER + GMAIL_APP_PASSWORD");
  if (!rawFrom && !hasGmail) missing.push("EMAIL_FROM");
  return {
    configured: Boolean((apiKey && !usingTestSender) || hasGmail),
    from,
    usingTestSender,
    missing,
    adminRecipients: getAdminNotificationRecipients(explicitAdminEmails),
    siteUrl: getSiteUrl(),
  };
}

/** Envoie un e-mail de test aux destinataires admin pour valider la configuration Resend. */
export async function sendEmailConfigurationTest(
  explicitAdminEmails?: string | string[]
): Promise<AdminEmailReport> {
  const config = getEmailConfigStatus(explicitAdminEmails);
  if (config.adminRecipients.length === 0) {
    return {
      ok: false,
      recipients: [],
      errors: ["Aucune adresse administrateur configurée (ADMIN_EMAIL)."],
    };
  }
  const html = wrapEmailLayout(
    "Test de configuration e-mail",
    `
      <p><strong>Votre configuration e-mail ZAMBIA STORE fonctionne.</strong></p>
      <p>Cet e-mail de test a été envoyé depuis l'application vers :</p>
      <ul>
        ${config.adminRecipients.map((r) => `<li>${escapeHtml(r)}</li>`).join("")}
      </ul>
      <p style="font-size:13px;color:#3f3f46;">
        Expéditeur configuré : <strong>${escapeHtml(config.from)}</strong>
      </p>
      <p style="font-size:13px;color:#3f3f46;">
        Les nouvelles ventes, livraisons, annulations et remboursements vous seront notifiés à ces adresses.
      </p>
      <p style="margin-top:18px;">
        <a href="${escapeHtml(config.siteUrl)}/zsadmin?tab=orders" style="display:inline-block;background:#0a0a0b;color:#ffffff;padding:10px 18px;border-radius:10px;text-decoration:none;font-weight:700;font-size:13px;">Ouvrir le back-office</a>
      </p>
    `
  );

  const results = await Promise.all(
    config.adminRecipients.map(async (to) => {
      const result = await sendTransactionalEmail({
        to,
        subject: "[Test] ZAMBIA STORE — Configuration e-mail opérationnelle",
        html,
      });
      return { to, result };
    })
  );
  const errors = results
    .filter((r) => !r.result.ok)
    .map((r) => `${r.to}: ${r.result.error || "échec d'envoi"}`);
  return {
    ok: results.some((r) => r.result.ok),
    recipients: config.adminRecipients,
    errors,
  };
}

function getPaymentMethodLabel(method: Order["paymentMethod"]): string {
  switch (method) {
    case "stripe":
      return "Carte bancaire (Stripe)";
    case "feexpay_momo":
      return "Mobile Money (FeexPay)";
    case "bank_transfer_demo":
      return "Virement bancaire";
    case "mobile_money_demo":
      return "Mobile Money";
    default:
      return "Carte bancaire";
  }
}

function renderOrderItemsRows(order: Order): string {
  return order.items
    .map(
      (i) =>
        `<tr>
          <td style="padding:8px 0;border-bottom:1px solid #f4f4f5;">
            <strong>${i.quantity}× ${escapeHtml(i.productTitle)}</strong><br/>
            <span style="font-size:12px;color:#71717a;">${escapeHtml(i.size)} · ${escapeHtml(
              i.colorName
            )} · ${escapeHtml(i.material)}${
              i.customPrintText
                ? ` · Personnalisation : ${escapeHtml(i.customPrintText)}`
                : ""
            }</span>
          </td>
          <td style="padding:8px 0;border-bottom:1px solid #f4f4f5;text-align:right;font-weight:700;">
            ${formatPrice(i.unitPriceCents * i.quantity, "fr")}
          </td>
        </tr>`
    )
    .join("");
}

function formatShippingAddress(order: Order): string {
  const a = order.shippingAddress;
  return [
    a.fullName,
    a.line1,
    a.line2,
    `${a.postalCode} ${a.city}`,
    a.country,
  ]
    .filter((part) => Boolean(part && part.trim()))
    .map((part) => escapeHtml(part as string))
    .join("<br/>");
}

function buildCustomerTrackingMessage(status: Order["status"]): string {
  switch (status) {
    case "payee":
      return "Votre paiement est bien confirmé : notre atelier prépare votre commande.";
    case "en_preparation":
      return "Votre commande est en cours de préparation dans notre atelier.";
    case "expediee":
      return "Votre commande a été expédiée et est en route vers vous.";
    case "livree":
      return "Votre commande est marquée comme livrée. Merci pour votre confiance !";
    case "annulee":
      return "Votre commande a été annulée. Si un paiement avait été effectué, notre équipe vous contactera pour le remboursement.";
    case "remboursee":
      return "Le remboursement de votre commande a été traité sous 24h sur votre moyen de paiement d'origine.";
    default:
      return `Le statut de votre commande vient d'être mis à jour.`;
  }
}

function adminOrderSubject(order: Order, event: "new" | "status"): string {
  const ref = order.reference;
  const amount = formatPrice(order.totalCents, "fr");
  if (event === "new") {
    return order.status === "payee"
      ? `[Nouvelle vente] ${ref} — ${amount}`
      : `[Nouvelle commande] ${ref} — ${amount} (paiement en attente)`;
  }
  switch (order.status) {
    case "payee":
      return `[Vente confirmée] ${ref} — ${amount}`;
    case "en_preparation":
      return `[Commande en préparation] ${ref} — ${amount}`;
    case "expediee":
      return `[Commande expédiée] ${ref} — ${amount}`;
    case "livree":
      return `[Commande livrée] ${ref} — ${order.customerName}`;
    case "annulee":
      return `[Commande annulée] ${ref} — ${order.customerName}`;
    case "remboursee":
      return `[Commande remboursée] ${ref} — ${order.customerName}`;
    default:
      return `[Commande ${ref}] Statut : ${getOrderStatusLabel(order.status, "fr")}`;
  }
}

export async function sendAdminOrderNotificationEmail(
  order: Order,
  event: "new" | "status",
  explicitAdminEmails?: string | string[]
): Promise<AdminEmailReport> {
  const recipients = getAdminNotificationRecipients(explicitAdminEmails);
  if (recipients.length === 0) {
    console.error(
      "[Email] Aucun destinataire admin configuré pour la commande",
      order.reference
    );
    return {
      ok: false,
      recipients: [],
      errors: ["Aucune adresse administrateur configurée (ADMIN_EMAIL)."],
    };
  }

  const siteUrl = getSiteUrl();
  const statusLabel = getOrderStatusLabel(order.status, "fr");
  const itemsRows = renderOrderItemsRows(order);
  const heading =
    event === "new"
      ? order.status === "payee"
        ? "Nouvelle vente confirmée"
        : "Nouvelle commande en attente de paiement"
      : `Commande mise à jour : ${statusLabel}`;

  const html = wrapEmailLayout(
    `${heading} — ${order.reference}`,
    `
      <p><strong>${escapeHtml(heading)}</strong></p>
      <p>Commande <strong>${escapeHtml(order.reference)}</strong> — statut actuel : <strong>${escapeHtml(
        statusLabel
      )}</strong></p>
      <p style="font-size:13px;color:#3f3f46;">
        Client : <strong>${escapeHtml(order.customerName)}</strong><br/>
        E-mail : ${escapeHtml(order.customerEmail)}<br/>
        Téléphone : ${escapeHtml(order.customerPhone || "—")}
      </p>
      <p style="font-size:13px;color:#3f3f46;">
        Livraison :<br/>${formatShippingAddress(order)}
      </p>
      <table style="width:100%;border-collapse:collapse;margin:16px 0;">
        ${itemsRows}
      </table>
      <p style="font-size:13px;color:#3f3f46;">
        Sous-total : ${formatPrice(order.subtotalCents, "fr")}<br/>
        ${
          order.discountCents > 0
            ? `Remise${order.promoCode ? ` (${escapeHtml(order.promoCode)})` : ""} : -${formatPrice(
                order.discountCents,
                "fr"
              )}<br/>`
            : ""
        }
        Livraison : ${formatPrice(order.shippingCents, "fr")}<br/>
        <strong style="font-size:15px;">Total TTC : ${formatPrice(order.totalCents, "fr")}</strong>
      </p>
      <p style="font-size:13px;color:#3f3f46;">
        Paiement : ${escapeHtml(getPaymentMethodLabel(order.paymentMethod))}${
          order.paymentRef ? ` — réf. ${escapeHtml(order.paymentRef)}` : ""
        }
      </p>
      <p style="margin-top:18px;">
        <a href="${siteUrl}/zsadmin?tab=orders" style="display:inline-block;background:#0a0a0b;color:#ffffff;padding:10px 18px;border-radius:10px;text-decoration:none;font-weight:700;font-size:13px;">Ouvrir le back-office</a>
      </p>
    `
  );

  const subject = adminOrderSubject(order, event);
  const results = await Promise.all(
    recipients.map(async (to) => {
      const result = await sendTransactionalEmail({ to, subject, html });
      return { to, result };
    })
  );
  const errors = results
    .filter((r) => !r.result.ok)
    .map((r) => `${r.to}: ${r.result.error || "échec d'envoi"}`);
  if (errors.length > 0) {
    console.error("[Email] Notification admin non délivrée :", errors.join(" | "));
  }
  return {
    ok: results.some((r) => r.result.ok),
    recipients,
    errors,
  };
}

export async function sendOrderConfirmationEmails(
  order: Order,
  adminEmails?: string | string[]
): Promise<OrderEmailReport> {
  const siteUrl = getSiteUrl();
  const trackingUrl = `${siteUrl}/suivi?token=${encodeURIComponent(order.trackingToken)}`;
  const receiptUrl = `${siteUrl}/confirmation/${encodeURIComponent(order.trackingToken)}`;
  const itemsRows = renderOrderItemsRows(order);
  const pendingTransfer = order.status === "en_attente_paiement";

  const html = wrapEmailLayout(
    `Confirmation de commande ${order.reference}`,
    `
      <p>Bonjour <strong>${escapeHtml(order.customerName)}</strong>,</p>
      <p>Merci pour votre commande chez <strong>ZAMBIA STORE</strong> ! Votre commande <strong>${escapeHtml(
        order.reference
      )}</strong> est bien enregistrée.</p>
      ${
        pendingTransfer
          ? `<p style="background:#fef3c7;border:1px solid #fde68a;border-radius:10px;padding:10px 14px;font-size:13px;">Votre commande est en attente de réception du virement bancaire. Elle passera en préparation dès confirmation.</p>`
          : ""
      }
      <table style="width:100%;border-collapse:collapse;margin:16px 0;">
        ${itemsRows}
      </table>
      <p style="text-align:right;font-size:16px;font-weight:800;margin-top:12px;">
        Total TTC : ${formatPrice(order.totalCents, "fr")}
      </p>
      <p style="margin-top:20px;">
        <a href="${trackingUrl}" style="display:inline-block;background:#0a0a0b;color:#ffffff;padding:10px 18px;border-radius:10px;text-decoration:none;font-weight:700;font-size:13px;">Suivre ma commande</a>
        <a href="${receiptUrl}" style="display:inline-block;margin-left:8px;border:1px solid #d4d4d8;color:#0a0a0b;padding:10px 16px;border-radius:10px;text-decoration:none;font-weight:600;font-size:13px;">Voir mon reçu</a>
      </p>
      <p style="margin-top:14px;font-size:12px;color:#71717a;">
        Retrouvez toutes vos commandes à tout moment dans votre
        <a href="${siteUrl}/compte" style="color:#0a0a0b;font-weight:700;">espace client</a>.
      </p>
    `
  );

  const [customer, admin] = await Promise.all([
    sendTransactionalEmail({
      to: order.customerEmail,
      subject: `ZAMBIA STORE — Confirmation de votre commande ${order.reference}`,
      html,
    }),
    sendAdminOrderNotificationEmail(order, "new", adminEmails),
  ]);
  if (!customer.ok) {
    console.error(
      "[Email] Confirmation client non envoyée :",
      order.reference,
      customer.error
    );
  }
  return { customer, admin };
}

export async function sendOrderStatusUpdateEmail(
  order: Order
): Promise<EmailSendResult> {
  const siteUrl = getSiteUrl();
  const trackingUrl = `${siteUrl}/suivi?token=${encodeURIComponent(order.trackingToken)}`;
  const statusLabel = getOrderStatusLabel(order.status, "fr");

  const result = await sendTransactionalEmail({
    to: order.customerEmail,
    subject: `ZAMBIA STORE — Mise à jour commande ${order.reference} : ${statusLabel}`,
    html: wrapEmailLayout(
      `Suivi de commande ${order.reference}`,
      `
        <p>Bonjour <strong>${escapeHtml(order.customerName)}</strong>,</p>
        <p>Le statut de votre commande <strong>${escapeHtml(
          order.reference
        )}</strong> vient d'être mis à jour :</p>
        <p style="display:inline-block;background:#f4f4f5;padding:8px 14px;border-radius:8px;font-weight:700;">${escapeHtml(
          statusLabel
        )}</p>
        <p>${escapeHtml(buildCustomerTrackingMessage(order.status))}</p>
        ${
          order.status === "livree"
            ? `<div style="margin-top:16px;padding:14px 16px;border-radius:12px;background:#faf8f5;border:1px solid #e7e0d3;">
                <p style="margin:0 0 8px 0;font-weight:700;color:#0a0a0b;">Votre avis compte pour l'atelier</p>
                <p style="margin:0 0 12px 0;font-size:13px;color:#3f3f46;">Partagez votre retour sur la coupe, le grammage et la finition directement sur la fiche produit en tant qu'acheteur vérifié.</p>
                <a href="${siteUrl}/catalogue" style="display:inline-block;border:1px solid #0a0a0b;color:#0a0a0b;padding:8px 14px;border-radius:999px;text-decoration:none;font-weight:700;font-size:12px;">Donner mon avis</a>
              </div>`
            : ""
        }
        <p style="margin-top:18px;">
          <a href="${trackingUrl}" style="display:inline-block;background:#0a0a0b;color:#ffffff;padding:10px 18px;border-radius:10px;text-decoration:none;font-weight:700;font-size:13px;">Consulter le suivi</a>
        </p>
      `
    ),
  });
  if (!result.ok) {
    console.error(
      "[Email] Mise à jour client non envoyée :",
      order.reference,
      result.error
    );
  }
  return result;
}

export async function sendOrderStatusChangeEmails(
  order: Order,
  adminEmails?: string | string[],
  options?: { notifyAdmin?: boolean }
): Promise<OrderEmailReport> {
  const customer = await sendOrderStatusUpdateEmail(order);
  const admin = options?.notifyAdmin
    ? await sendAdminOrderNotificationEmail(order, "status", adminEmails)
    : { ok: false, recipients: [], errors: [] };
  return { customer, admin };
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function sendSupportTicketEmail(
  ticket: SupportTicket,
  type: "created" | "replied",
  replyBody?: string
): Promise<boolean> {
  const subject =
    type === "created"
      ? `ZAMBIA STORE SAV — Demande ${ticket.ticketNumber} bien reçue`
      : `ZAMBIA STORE SAV — Nouvelle réponse sur votre ticket ${ticket.ticketNumber}`;

  const body =
    type === "created"
      ? `<p>Bonjour <strong>${escapeHtml(ticket.requesterName)}</strong>,</p>
         <p>Votre demande SAV <strong>${escapeHtml(ticket.ticketNumber)}</strong> (« ${escapeHtml(ticket.subject)} ») a bien été enregistrée. Notre équipe vous répondra au plus vite.</p>`
      : `<p>Bonjour <strong>${escapeHtml(ticket.requesterName)}</strong>,</p>
         <p>Notre équipe SAV vient de répondre à votre ticket <strong>${escapeHtml(ticket.ticketNumber)}</strong> :</p>
         <blockquote style="border-left:3px solid #c86d3b;margin:14px 0;padding:8px 14px;background:#fafafa;color:#27272a;">${escapeHtml(replyBody || "")}</blockquote>`;

  const result = await sendTransactionalEmail({
    to: ticket.requesterEmail,
    subject,
    html: wrapEmailLayout(`Service client ${ticket.ticketNumber}`, body),
  });
  return result.ok;
}

export async function sendSupportTicketClientReplyEmail(
  ticket: SupportTicket,
  replyBody: string,
  recipients: string[]
): Promise<boolean> {
  const validRecipients = Array.from(
    new Set(recipients.map((r) => r.trim().toLowerCase()).filter(Boolean))
  );
  if (validRecipients.length === 0) return false;

  const body = `
    <p>Le client <strong>${escapeHtml(ticket.requesterName)}</strong> (${escapeHtml(
      ticket.requesterEmail
    )}) a répondu au ticket SAV <strong>${escapeHtml(ticket.ticketNumber)}</strong> :</p>
    <p style="font-size:12px;color:#71717a;margin-top:-6px;">Sujet : ${escapeHtml(ticket.subject)}</p>
    <blockquote style="border-left:3px solid #c86d3b;margin:14px 0;padding:8px 14px;background:#fafafa;color:#27272a;">${escapeHtml(
      replyBody
    )}</blockquote>
    <p style="font-size:12px;color:#71717a;">Retrouvez la conversation complète dans le back-office : Paramètres SAV → /zsadmin?tab=tickets</p>
  `;

  const result = await sendTransactionalEmail({
    to: validRecipients,
    subject: `ZAMBIA STORE SAV — Nouvelle réponse client sur ${ticket.ticketNumber}`,
    html: wrapEmailLayout(`Réponse client ${ticket.ticketNumber}`, body),
    replyTo: ticket.requesterEmail,
  });
  return result.ok;
}

export async function sendCartReminderEmail(
  email: string,
  itemsSummary: string,
  subtotalCents: number,
  promoCode = "ZAMBIA10",
  siteUrlOverride?: string,
  promoDiscountPercent = 10
): Promise<EmailSendResult> {
  const siteUrl = getSiteUrl(siteUrlOverride);
  const safePromo = escapeHtml(promoCode);
  const safePercent = Math.min(
    98,
    Math.max(1, Math.round(promoDiscountPercent || 10))
  );
  return sendTransactionalEmail({
    to: email,
    subject: `Votre sélection ZAMBIA STORE vous attend (-${safePercent} % avec ${promoCode})`,
    html: wrapEmailLayout(
      "Votre panier sauvegardé",
      `
        <p>Votre sélection vous attend toujours chez <strong>ZAMBIA STORE</strong> :</p>
        <p style="background:#fafafa;padding:12px 14px;border-radius:10px;border:1px solid #e4e4e7;">
          ${escapeHtml(itemsSummary)}<br/>
          <strong>Sous-total : ${formatPrice(subtotalCents, "fr")}</strong>
        </p>
        <p>Profitez de <strong>-${safePercent} %</strong> avec le code <strong>${safePromo}</strong> :</p>
        <p style="margin-top:16px;">
          <a href="${siteUrl}/commande?promo=${encodeURIComponent(promoCode)}" style="display:inline-block;background:#0a0a0b;color:#ffffff;padding:10px 18px;border-radius:10px;text-decoration:none;font-weight:700;font-size:13px;">Finaliser ma commande</a>
        </p>
      `
    ),
  });
}

export async function sendWelcomeCustomerEmail(
  email: string,
  fullName: string,
  siteUrlOverride?: string
): Promise<EmailSendResult> {
  const siteUrl = getSiteUrl(siteUrlOverride);
  const safeName = escapeHtml(fullName || email.split("@")[0] || "Client");
  return sendTransactionalEmail({
    to: email,
    subject: "Bienvenue chez ZAMBIA STORE — Votre compte client est actif",
    html: wrapEmailLayout(
      "Bienvenue chez ZAMBIA STORE",
      `
        <p>Bonjour <strong>${safeName}</strong>,</p>
        <p>Votre compte client <strong>ZAMBIA STORE</strong> a bien été créé et activé.</p>
        <p>Vous pouvez dès maintenant suivre vos commandes, retrouver vos favoris sur tous vos appareils et enregistrer vos adresses de livraison.</p>
        <p style="margin-top:18px;">
          <a href="${siteUrl}/compte" style="display:inline-block;background:#0a0a0b;color:#ffffff;padding:11px 20px;border-radius:10px;text-decoration:none;font-weight:700;font-size:13px;">Accéder à mon espace client</a>
        </p>
        <p style="margin-top:14px;font-size:12px;color:#71717a;">Merci pour votre confiance — L'équipe ZAMBIA STORE.</p>
      `
    ),
  });
}

export async function sendPasswordResetEmail(
  email: string,
  resetUrl: string
): Promise<EmailSendResult> {
  const safeUrl = escapeHtml(resetUrl);
  return sendTransactionalEmail({
    to: email,
    subject: "ZAMBIA STORE — Réinitialisation de votre mot de passe",
    html: wrapEmailLayout(
      "Réinitialiser votre mot de passe",
      `
        <p>Bonjour,</p>
        <p>Vous avez demandé à réinitialiser le mot de passe de votre compte <strong>ZAMBIA STORE</strong>.</p>
        <p style="margin-top:18px;">
          <a href="${safeUrl}" style="display:inline-block;background:#0a0a0b;color:#ffffff;padding:11px 20px;border-radius:10px;text-decoration:none;font-weight:700;font-size:13px;">Choisir un nouveau mot de passe</a>
        </p>
        <p style="margin-top:14px;font-size:12px;color:#71717a;">Ce lien est valable pendant 1 heure. Si vous n'êtes pas à l'origine de cette demande, vous pouvez ignorer cet e-mail en toute sécurité.</p>
      `
    ),
  });
}
