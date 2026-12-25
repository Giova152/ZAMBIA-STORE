import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  checkFeexPayStatus,
  eurCentsToXof,
  FEEXPAY_OPERATORS,
  FeexPayOperatorCode,
  getEurToXofRate,
  getFeexPayConfig,
  initiateFeexPayPayment,
  normalizeFeexPayPhone,
} from "@/lib/feexpay";

const OPERATOR_CODES = FEEXPAY_OPERATORS.map((o) => o.code) as [
  FeexPayOperatorCode,
  ...FeexPayOperatorCode[],
];

const InitFeexPaySchema = z.object({
  amountCents: z.number().int().min(100),
  operator: z.enum(OPERATOR_CODES),
  phoneNumber: z.string().min(8, "Numéro Mobile Money invalide").max(24),
  customerName: z.string().min(2).max(120),
  customerEmail: z.string().email(),
  description: z.string().max(160).optional(),
});

/**
 * GET /api/payments/feexpay
 * - Sans paramètre : retourne la configuration publique (disponibilité, taux XOF, opérateurs).
 * - Avec ?reference=<ref> : interroge en direct l'état d'une transaction FeexPay.
 */
export async function GET(req: NextRequest) {
  const cfg = getFeexPayConfig();
  const reference = req.nextUrl.searchParams.get("reference")?.trim();

  if (reference) {
    if (!cfg.configured) {
      return NextResponse.json(
        { error: "FeexPay n'est pas configuré." },
        { status: 503 }
      );
    }
    const status = await checkFeexPayStatus(reference);
    return NextResponse.json(status);
  }

  return NextResponse.json({
    configured: cfg.configured,
    mode: cfg.mode,
    rateXof: getEurToXofRate(),
    operators: FEEXPAY_OPERATORS,
  });
}

/**
 * POST /api/payments/feexpay
 * Déclenche une demande de paiement Mobile Money (Request-to-Pay) via FeexPay API v2.
 */
export async function POST(req: NextRequest) {
  try {
    const cfg = getFeexPayConfig();
    if (!cfg.configured) {
      return NextResponse.json(
        {
          error:
            "Le paiement Mobile Money FeexPay est temporairement indisponible. Veuillez choisir un autre moyen de paiement.",
          notConfigured: true,
        },
        { status: 503 }
      );
    }

    const body = await req.json();
    const parsed = InitFeexPaySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Informations Mobile Money invalides.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const operatorInfo = FEEXPAY_OPERATORS.find((o) => o.code === input.operator)!;
    const normalizedPhone = normalizeFeexPayPhone(input.phoneNumber, operatorInfo.dialCode);
    const amountXof = eurCentsToXof(input.amountCents);

    const nameParts = input.customerName.trim().split(/\s+/);
    const firstName = nameParts[0] || "Client";
    const lastName = nameParts.slice(1).join(" ") || "ZAMBIA";

    const result = await initiateFeexPayPayment({
      operator: input.operator,
      amountXof,
      phoneNumber: normalizedPhone,
      firstName,
      lastName,
      email: input.customerEmail.trim(),
      description: input.description || `Commande ZAMBIA STORE (${amountXof} FCFA)`,
      callbackInfo: input.customerEmail.trim(),
    });

    if (!result.ok || !result.reference) {
      return NextResponse.json(
        { error: result.error || "Impossible d'initier le paiement Mobile Money." },
        { status: 400 }
      );
    }

    return NextResponse.json({
      reference: result.reference,
      status: result.status || "PENDING",
      amountXof,
      operator: operatorInfo.label,
      phoneNumber: normalizedPhone,
      paymentUrl: result.paymentUrl,
    });
  } catch (err) {
    console.error("[POST /api/payments/feexpay]", err);
    return NextResponse.json(
      { error: "Erreur serveur lors de l'initiation Mobile Money." },
      { status: 500 }
    );
  }
}
