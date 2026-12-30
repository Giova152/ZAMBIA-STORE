import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import Stripe from "stripe";
import {
  appendAuditLog,
  readStoreAsync,
  syncOrderToSupabase,
  writeStoreAsync,
} from "@/lib/store-server";
import { sendOrderStatusChangeEmails } from "@/lib/email";

/**
 * Webhook Stripe — reçoit les événements de paiement.
 * SÉCURITÉ :
 * - Rejet immédiat si la signature Stripe est invalide ou absente.
 * - Rejet si STRIPE_WEBHOOK_SECRET n'est pas configurée.
 * - Ne traite que les événements attendus.
 */
const ALLOWED_EVENTS = new Set([
  "payment_intent.succeeded",
  "payment_intent.payment_failed",
  "charge.refunded",
]);

function getStripe(): Stripe {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey || !secretKey.startsWith("sk_")) {
    throw new Error("STRIPE_SECRET_KEY non configurée.");
  }
  return new Stripe(secretKey, {
    apiVersion: "2026-12-16.endive",
  });
}

export async function POST(req: NextRequest) {
  if (!process.env.STRIPE_WEBHOOK_SECRET) {
    console.error("[Webhook] STRIPE_WEBHOOK_SECRET non configurée.");
    return NextResponse.json(
      { error: "Webhook non configuré." },
      { status: 503 }
    );
  }

  const body = await req.text();
  const headerList = await headers();
  const signature = headerList.get("stripe-signature");

  if (!signature) {
    console.warn("[Webhook] Signature manquante.");
    return NextResponse.json({ error: "Signature manquante." }, { status: 400 });
  }

  let event: Stripe.Event;

  try {
    event = getStripe().webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch (err: any) {
    console.warn("[Webhook] Signature invalide:", err.message);
    return NextResponse.json({ error: "Signature invalide." }, { status: 400 });
  }

  if (!ALLOWED_EVENTS.has(event.type)) {
    return NextResponse.json({ received: true });
  }

  try {
    const store = await readStoreAsync();

    if (event.type === "charge.refunded") {
      const charge = event.data.object as Stripe.Charge;
      const piId =
        typeof charge.payment_intent === "string"
          ? charge.payment_intent
          : charge.payment_intent?.id;
      if (!piId) {
        return NextResponse.json({ received: true, matched: false });
      }
      const order = store.orders.find((o) => o.paymentRef === piId);
      if (!order) {
        return NextResponse.json({ received: true, matched: false });
      }
      const now = new Date().toISOString();
      let changed = false;
      if (order.status !== "remboursee") {
        order.status = "remboursee";
        changed = true;
      }
      if (changed) {
        appendAuditLog(store, {
          actorEmail: "webhook@stripe.com",
          action: "stripe.webhook.charge.refunded",
          entityType: "order",
          entityId: order.reference,
          details: `Webhook Stripe charge.refunded (${piId}) -> statut commande : remboursee`,
        });
        await writeStoreAsync(store);
        await syncOrderToSupabase(order);
        await sendOrderStatusChangeEmails(order, [store.settings.supportEmail]).catch((err) =>
          console.error("[Stripe Webhook] Erreur envoi e-mail:", err)
        );
      }
      return NextResponse.json({
        received: true,
        matched: true,
        changed,
        status: order.status,
      });
    }

    const paymentIntent = event.data.object as Stripe.PaymentIntent;
    const order = store.orders.find(
      (o) => o.paymentRef === paymentIntent.id
    );

    if (!order) {
      // Le webhook peut arriver avant l'enregistrement de la commande :
      // la création de commande revérifie de toute façon le PaymentIntent.
      return NextResponse.json({ received: true, matched: false });
    }

    if (paymentIntent.metadata?.source !== "zambia-store-checkout") {
      return NextResponse.json({ received: true, matched: false });
    }

    const now = new Date().toISOString();
    let changed = false;

    if (event.type === "payment_intent.succeeded") {
      if (
        paymentIntent.amount !== order.totalCents ||
        (paymentIntent.currency || "").toLowerCase() !== "eur"
      ) {
        console.warn(
          "[Webhook] Montant/devise Stripe incohérent avec la commande",
          order.reference
        );
        return NextResponse.json({ received: true, matched: true, changed: false });
      }
      if (
        order.status === "en_attente_paiement" ||
        order.status === "brouillon"
      ) {
        order.status = "payee";
        order.timeline = order.timeline.map((step) =>
          step.status === "payee" || step.status === "en_attente_paiement"
            ? {
                ...step,
                status: "payee",
                label: "Paiement carte bancaire (Stripe) confirmé",
                date: step.date || now,
                completed: true,
              }
            : step
        );
        changed = true;
      }
    } else if (event.type === "payment_intent.payment_failed") {
      if (order.status === "en_attente_paiement") {
        order.status = "annulee";
        order.timeline = order.timeline.map((step) =>
          step.status === "en_attente_paiement"
            ? {
                ...step,
                label: "Paiement carte bancaire échoué",
                date: now,
                completed: false,
              }
            : step
        );
        changed = true;
      }
    }

    if (changed) {
      appendAuditLog(store, {
        actorEmail: "webhook@stripe.com",
        action: `stripe.webhook.${event.type}`,
        entityType: "order",
        entityId: order.reference,
        details: `Webhook Stripe (${paymentIntent.id}) -> statut commande : ${order.status}`,
      });
      await writeStoreAsync(store);
      await syncOrderToSupabase(order);
      await sendOrderStatusChangeEmails(order, [store.settings.supportEmail], {
        notifyAdmin: order.status === "payee",
      }).catch((err) =>
        console.error("[Stripe Webhook] Erreur envoi e-mail:", err)
      );
    }

    return NextResponse.json({
      received: true,
      matched: true,
      changed,
      status: order.status,
    });
  } catch (err) {
    console.error("[POST /api/webhooks/stripe]", err);
    return NextResponse.json(
      { error: "Webhook processing error" },
      { status: 500 }
    );
  }
}
