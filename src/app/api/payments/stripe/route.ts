import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import Stripe from "stripe";

/**
 * Crée une Stripe PaymentIntent pour paiement par carte bancaire.
 * Le numéro de carte et le CVC sont saisis côté client via Stripe Elements
 * et ne transitent JAMAIS par ce serveur.
 */
const schema = z.object({
  amountCents: z.number().int().min(100),
  currency: z.string().default("eur"),
  customerEmail: z.string().email().optional(),
  metadata: z.record(z.string()).optional(),
});

let stripe: Stripe | null = null;

function getStripe(): Stripe {
  if (!stripe) {
    const secretKey = process.env.STRIPE_SECRET_KEY;
    if (!secretKey || !secretKey.startsWith("sk_")) {
      throw new Error("STRIPE_SECRET_KEY non configuré ou invalide.");
    }
    stripe = new Stripe(secretKey, {
      apiVersion: "2026-12-16.endive",
    });
  }
  return stripe;
}

export async function POST(req: NextRequest) {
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
    const stripeClient = getStripe();

    const paymentIntent = await stripeClient.paymentIntents.create({
      amount: amountCents,
      currency,
      automatic_payment_methods: { enabled: true },
      receipt_email: customerEmail,
      metadata: {
        ...(metadata ?? {}),
        source: "zambia-store-checkout",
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
    console.error("[Stripe] Erreur création PaymentIntent:", err.message);
    return NextResponse.json(
      { error: err.message || "Erreur lors de la création du paiement Stripe." },
      { status: 500 }
    );
  }
}
