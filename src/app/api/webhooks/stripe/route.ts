import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import Stripe from "stripe";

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

  const paymentIntent = event.data.object as Stripe.PaymentIntent;

  switch (event.type) {
    case "payment_intent.succeeded": {
      console.log(
        `[Webhook] Paiement réussi : PI=${paymentIntent.id} Montant=${paymentIntent.amount} ${paymentIntent.currency}`
      );
      // TODO : Marquer la commande comme payée dans ta base de données (Supabase / fichier JSON)
      // Exemple : await updateOrderByPaymentIntent(paymentIntent.id, "paid");
      break;
    }
    case "payment_intent.payment_failed": {
      console.warn(
        `[Webhook] Paiement échoué : PI=${paymentIntent.id}`
      );
      // TODO : Marquer la commande comme échouée
      break;
    }
    default:
      break;
  }

  return NextResponse.json({ received: true });
}
