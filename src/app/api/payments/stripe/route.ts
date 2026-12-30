import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import Stripe from "stripe";
import { validateStripeKeys, maskSecret } from "@/lib/security";
import { getStripeChargeCents } from "@/lib/format";

/**
 * Crée une Stripe PaymentIntent pour paiement par carte bancaire.
 * SÉCURITÉ :
 * - Rejet immédiat si STRIPE_SECRET_KEY absente ou invalide.
 * - Le numéro de carte et le CVC ne transitent JAMAIS par ce serveur (Stripe Elements côté client).
 * - Logs masqués (jamais de clé secrète complète).
 */
const schema = z.object({
  amountCents: z.number().int().min(1),
  currency: z.string().default("eur"),
  customerEmail: z.string().email().optional(),
  metadata: z.record(z.string()).optional(),
});

let stripe: Stripe | null = null;

function getStripe(): Stripe {
  const keys = validateStripeKeys();
  if (!keys.hasSecret) {
    throw new Error("STRIPE_SECRET_KEY non configurée côté serveur.");
  }
  if (!stripe) {
    const secretKey = process.env.STRIPE_SECRET_KEY!;
    stripe = new Stripe(secretKey, {
      apiVersion: "2026-12-16.endive",
    });
  }
  return stripe;
}

export async function GET() {
  const keys = validateStripeKeys();
  return NextResponse.json({
    configured: keys.hasPublishable && keys.hasSecret,
    publishableKey: keys.hasPublishable ? keys.publishableKey : null,
  });
}

export async function POST(req: NextRequest) {
  const keys = validateStripeKeys();

  if (!keys.hasPublishable || !keys.hasSecret) {
    console.error(
      `[Stripe] Configuration manquante : publishable=${keys.hasPublishable}, secret=${keys.hasSecret}`
    );
    return NextResponse.json(
      { error: "Le paiement par carte n'est pas configuré sur ce serveur." },
      { status: 503 }
    );
  }

  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Paramètres de paiement invalides." },
        { status: 400 }
      );
    }

    const { amountCents, currency, customerEmail, metadata } = parsed.data;
    const chargeCents = getStripeChargeCents(amountCents);
    const stripeClient = getStripe();

    const paymentIntent = await stripeClient.paymentIntents.create({
      amount: chargeCents,
      currency,
      automatic_payment_methods: { enabled: true },
      receipt_email: customerEmail,
      metadata: {
        ...(metadata ?? {}),
        source: "zambia-store-checkout",
        created_at: new Date().toISOString(),
      },
    });

    return NextResponse.json({
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id,
      amount: paymentIntent.amount,
      currency: paymentIntent.currency,
      status: paymentIntent.status,
    });
  } catch (err: any) {
    console.error("[Stripe] Erreur création PaymentIntent:", maskSecret(err.message));
    return NextResponse.json(
      { error: "Erreur lors de la création du paiement Stripe." },
      { status: 500 }
    );
  }
}
