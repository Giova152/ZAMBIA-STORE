import { Order, SupportTicket } from "@/types/store";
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

/**
 * Envoi d'e-mails transactionnels via Resend REST API.
 * S'active automatiquement dès que RESEND_API_KEY est présent dans l'environnement.
 */
export async function sendTransactionalEmail(
  params: SendEmailParams
): Promise<EmailSendResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    return {
      ok: false,
      code: "email_not_configured",
      error: "Service e-mail non configuré : la variable RESEND_API_KEY est manquante.",
    };
  }

  const from = process.env.EMAIL_FROM?.trim() || "ZAMBIA STORE <onboarding@resend.dev>";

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

export async function sendOrderConfirmationEmails(
  order: Order,
  adminEmail?: string
): Promise<void> {
  const siteUrl = getSiteUrl();
  const trackingUrl = `${siteUrl}/suivi?token=${encodeURIComponent(order.trackingToken)}`;
  const receiptUrl = `${siteUrl}/confirmation/${encodeURIComponent(order.trackingToken)}`;

  const itemsRows = order.items
    .map(
      (i) =>
        `<tr>
          <td style="padding:8px 0;border-bottom:1px solid #f4f4f5;">
            <strong>${i.quantity}× ${i.productTitle}</strong><br/>
            <span style="font-size:12px;color:#71717a;">${i.size} · ${i.colorName} · ${i.material}${
              i.customPrintText ? ` · Flocage : ${i.customPrintText}` : ""
            }</span>
          </td>
          <td style="padding:8px 0;border-bottom:1px solid #f4f4f5;text-align:right;font-weight:700;">
            ${formatPrice(i.unitPriceCents * i.quantity, "fr")}
          </td>
        </tr>`
    )
    .join("");

  const html = wrapEmailLayout(
    `Confirmation de commande ${order.reference}`,
    `
      <p>Bonjour <strong>${order.customerName}</strong>,</p>
      <p>Merci pour votre commande chez <strong>ZAMBIA STORE</strong> ! Votre commande <strong>${order.reference}</strong> est bien enregistrée.</p>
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

  await sendTransactionalEmail({
    to: order.customerEmail,
    subject: `ZAMBIA STORE — Confirmation de votre commande ${order.reference}`,
    html,
  });

  const notifyAdmin = adminEmail || process.env.ADMIN_EMAIL;
  if (notifyAdmin) {
    await sendTransactionalEmail({
      to: notifyAdmin,
      subject: `[Nouvelle commande] ${order.reference} — ${formatPrice(order.totalCents, "fr")}`,
      html: wrapEmailLayout(
        `Nouvelle commande ${order.reference}`,
        `<p>Client : <strong>${order.customerName}</strong> (${order.customerEmail})</p>
         <p>Montant : <strong>${formatPrice(order.totalCents, "fr")}</strong> (${order.items.length} ligne(s))</p>
         <p>Statut : ${getOrderStatusLabel(order.status, "fr")}</p>`
      ),
    });
  }
}

export async function sendOrderStatusUpdateEmail(order: Order): Promise<void> {
  const siteUrl = getSiteUrl();
  const trackingUrl = `${siteUrl}/suivi?token=${encodeURIComponent(order.trackingToken)}`;
  const statusLabel = getOrderStatusLabel(order.status, "fr");

  await sendTransactionalEmail({
    to: order.customerEmail,
    subject: `ZAMBIA STORE — Mise à jour commande ${order.reference} : ${statusLabel}`,
    html: wrapEmailLayout(
      `Suivi de commande ${order.reference}`,
      `
        <p>Bonjour <strong>${order.customerName}</strong>,</p>
        <p>Le statut de votre commande <strong>${order.reference}</strong> vient d'être mis à jour :</p>
        <p style="display:inline-block;background:#f4f4f5;padding:8px 14px;border-radius:8px;font-weight:700;">${statusLabel}</p>
        <p style="margin-top:18px;">
          <a href="${trackingUrl}" style="display:inline-block;background:#0a0a0b;color:#ffffff;padding:10px 18px;border-radius:10px;text-decoration:none;font-weight:700;font-size:13px;">Consulter le suivi</a>
        </p>
      `
    ),
  });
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
  siteUrlOverride?: string
): Promise<EmailSendResult> {
  const siteUrl = getSiteUrl(siteUrlOverride);
  const safePromo = escapeHtml(promoCode);
  return sendTransactionalEmail({
    to: email,
    subject: `Votre sélection ZAMBIA STORE vous attend (-10 % avec ${promoCode})`,
    html: wrapEmailLayout(
      "Votre panier sauvegardé",
      `
        <p>Votre sélection vous attend toujours chez <strong>ZAMBIA STORE</strong> :</p>
        <p style="background:#fafafa;padding:12px 14px;border-radius:10px;border:1px solid #e4e4e7;">
          ${escapeHtml(itemsSummary)}<br/>
          <strong>Sous-total : ${formatPrice(subtotalCents, "fr")}</strong>
        </p>
        <p>Profitez de <strong>-10 %</strong> avec le code <strong>${safePromo}</strong> :</p>
        <p style="margin-top:16px;">
          <a href="${siteUrl}/commande?promo=${encodeURIComponent(promoCode)}" style="display:inline-block;background:#0a0a0b;color:#ffffff;padding:10px 18px;border-radius:10px;text-decoration:none;font-weight:700;font-size:13px;">Finaliser ma commande</a>
        </p>
      `
    ),
  });
}
