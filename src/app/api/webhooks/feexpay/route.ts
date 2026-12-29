import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import {
  appendAuditLog,
  readStoreAsync,
  syncOrderToSupabase,
  writeStoreAsync,
} from "@/lib/store-server";
import { checkFeexPayStatus, getFeexPayConfig } from "@/lib/feexpay";
import { sendOrderStatusChangeEmails } from "@/lib/email";

type WebhookSignatureStatus = "valid" | "missing" | "invalid";

function verifyFeexPaySignature(
  rawBody: string,
  req: NextRequest
): WebhookSignatureStatus {
  const secret = process.env.FEEXPAY_WEBHOOK_SECRET?.trim();
  const headerSig =
    req.headers.get("x-feexpay-signature") ||
    req.headers.get("feexpay-signature") ||
    req.headers.get("x-webhook-signature") ||
    "";

  // Sans secret configuré, on ne peut pas valider la signature : le webhook
  // ne sera accepté que si la vérification serveur-à-serveur FeexPay réussit.
  if (!secret) return "missing";
  if (!headerSig) return "missing";

  const cleanSig = headerSig.replace(/^sha256=/i, "").trim();
  const expectedHex = crypto
    .createHmac("sha256", secret)
    .update(rawBody, "utf8")
    .digest("hex");

  try {
    const a = Buffer.from(cleanSig, "utf8");
    const b = Buffer.from(expectedHex, "utf8");
    if (a.length !== b.length) return "invalid";
    return crypto.timingSafeEqual(a, b) ? "valid" : "invalid";
  } catch {
    return "invalid";
  }
}

/**
 * Webhook serveur-à-serveur FeexPay (POST /api/webhooks/feexpay)
 * À renseigner dans votre tableau de bord FeexPay -> Menu Webhook.
 *
 * Reçoit les notifications SUCCESSFUL / FAILED et met à jour la commande
 * correspondante dans Supabase après vérification côté API FeexPay.
 */
export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const signatureStatus = verifyFeexPaySignature(rawBody, req);
    if (signatureStatus === "invalid") {
      return NextResponse.json({ error: "Signature webhook invalide" }, { status: 401 });
    }

    let payload: Record<string, unknown> | null = null;
    try {
      payload = JSON.parse(rawBody) as Record<string, unknown>;
    } catch {
      payload = null;
    }
    if (!payload) {
      return NextResponse.json({ error: "Payload JSON invalide" }, { status: 400 });
    }

    const reference =
      (typeof payload.reference === "string" && payload.reference.trim()) ||
      (typeof payload.order_id === "string" && payload.order_id.trim()) ||
      "";
    const incomingStatus = String(payload.status || "").toUpperCase();

    if (!reference) {
      return NextResponse.json({ received: true, ignored: "no_reference" });
    }

    // Vérification serveur-à-serveur auprès de FeexPay pour éviter les faux webhooks.
    // Si la signature HMAC n'est pas vérifiée, cette vérification devient obligatoire.
    let verifiedStatus = incomingStatus;
    let serverVerified = false;
    const cfg = getFeexPayConfig();
    if (cfg.configured) {
      const check = await checkFeexPayStatus(reference);
      if (check.ok) {
        verifiedStatus = check.status;
        serverVerified = true;
      }
    }

    if (signatureStatus !== "valid" && !serverVerified) {
      console.warn(
        "[FeexPay Webhook] Notification non vérifiée (signature absente et vérification API impossible)."
      );
      return NextResponse.json(
        { error: "Notification non vérifiable." },
        { status: 503 }
      );
    }

    const store = await readStoreAsync();
    const order = store.orders.find(
      (o) => o.paymentRef === reference || o.reference === reference
    );

    if (!order) {
      // Peut arriver si le webhook arrive avant la création de la commande (ou test webhook)
      return NextResponse.json({ received: true, matched: false });
    }

    const now = new Date().toISOString();
    let changed = false;

    if (verifiedStatus === "SUCCESSFUL" && order.status !== "payee") {
      order.status = "payee";
      order.timeline = order.timeline.map((step) =>
        step.status === "payee" || step.status === "en_attente_paiement"
          ? {
              ...step,
              status: "payee",
              label: "Paiement Mobile Money (FeexPay) confirmé",
              date: step.date || now,
              completed: true,
            }
          : step
      );
      changed = true;
    } else if (verifiedStatus === "FAILED" && order.status === "en_attente_paiement") {
      order.status = "annulee";
      changed = true;
    }

    if (changed) {
      appendAuditLog(store, {
        actorEmail: "webhook@feexpay.me",
        action: `feexpay.webhook.${verifiedStatus.toLowerCase()}`,
        entityType: "order",
        entityId: order.reference,
        details: `Webhook FeexPay (${reference}) -> statut commande : ${order.status}`,
      });
      await writeStoreAsync(store);
      await syncOrderToSupabase(order);
      await sendOrderStatusChangeEmails(order, [store.settings.supportEmail]).catch((err) =>
        console.error("[FeexPay Webhook] Erreur envoi e-mail:", err)
      );
    }

    return NextResponse.json({ received: true, matched: true, status: order.status });
  } catch (err) {
    console.error("[POST /api/webhooks/feexpay]", err);
    return NextResponse.json({ error: "Webhook processing error" }, { status: 500 });
  }
}
