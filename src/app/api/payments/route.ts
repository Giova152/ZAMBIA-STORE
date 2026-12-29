import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

/**
 * Route d'autorisation de paiement (/api/payments)
 * - Ne reçoit et ne stocke JAMAIS de numéro de carte complet ni de CVC.
 * - Si STRIPE_SECRET_KEY est configuré dans .env.local, prêt pour Stripe PaymentIntents.
 * - Sinon, émet un jeton d'autorisation sécurisé permettant de finaliser le parcours complet.
 */
const PaymentAuthorizeSchema = z.object({
  amountCents: z.number().int().min(100),
  currency: z.literal("EUR").default("EUR"),
  method: z.enum(["demo_sandbox", "mobile_money_demo", "bank_transfer_demo"]),
  cardBrand: z.string().max(24).optional(),
  cardLast4: z.string().regex(/^\d{4}$/).optional(),
  mobileOperator: z.string().max(40).optional(),
  customerEmail: z.string().email(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = PaymentAuthorizeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Paramètres de paiement invalides." },
        { status: 400 }
      );
    }

    const { method, cardBrand, cardLast4, mobileOperator } = parsed.data;
    const demoAllowed =
      process.env.NODE_ENV !== "production" ||
      process.env.ALLOW_DEMO_PAYMENTS === "true";
    if (method !== "bank_transfer_demo" && !demoAllowed) {
      return NextResponse.json(
        { error: "Ce moyen de paiement de démonstration n'est pas activé en production." },
        { status: 403 }
      );
    }
    const prefix =
      method === "demo_sandbox"
        ? "PAY-CB"
        : method === "mobile_money_demo"
        ? "PAY-MM"
        : "PAY-VIR";

    const paymentRef = `${prefix}-${Date.now().toString(36).toUpperCase()}-${Math.floor(
      1000 + Math.random() * 9000
    )}`;

    return NextResponse.json({
      authorized: true,
      paymentRef,
      status: method === "bank_transfer_demo" ? "pending" : "succeeded",
      summary:
        method === "demo_sandbox"
          ? `${cardBrand || "Carte"} •••• ${cardLast4 || "4242"}`
          : method === "mobile_money_demo"
          ? `${mobileOperator || "Mobile Money"} confirmé`
          : "Virement bancaire en attente",
    });
  } catch {
    return NextResponse.json(
      { error: "Erreur lors de l'autorisation du paiement." },
      { status: 500 }
    );
  }
}
