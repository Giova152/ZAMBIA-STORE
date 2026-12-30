import Stripe from "stripe";
import {
  checkFeexPayStatus,
  eurCentsToXof,
  getFeexPayConfig,
} from "@/lib/feexpay";
import { getStripeChargeCents } from "@/lib/format";

export type PaymentVerificationFailureStatus =
  | "failed"
  | "pending"
  | "unconfigured";

export type PaymentVerificationResult =
  | { ok: true; status: "succeeded"; paymentRef: string }
  | { ok: false; status: PaymentVerificationFailureStatus; error: string };

let stripeClient: Stripe | null = null;

function getStripeClient(): Stripe | null {
  const secretKey = process.env.STRIPE_SECRET_KEY?.trim();
  if (!secretKey || !secretKey.startsWith("sk_")) return null;
  if (!stripeClient) {
    stripeClient = new Stripe(secretKey, {
      apiVersion: "2026-12-16.endive",
    });
  }
  return stripeClient;
}

/**
 * Vérifie côté serveur qu'un PaymentIntent Stripe est réellement réglé,
 * émis par la boutique et correspondant au montant recalculé de la commande.
 */
export async function verifyStripePayment(
  paymentIntentId: string,
  expectedAmountCents: number
): Promise<PaymentVerificationResult> {
  const id = paymentIntentId.trim();
  if (!id || !id.startsWith("pi_")) {
    return {
      ok: false,
      status: "failed",
      error: "Référence de paiement carte invalide.",
    };
  }

  const stripe = getStripeClient();
  if (!stripe) {
    return {
      ok: false,
      status: "unconfigured",
      error: "Le paiement par carte n'est pas configuré sur ce serveur.",
    };
  }

  try {
    const intent = await stripe.paymentIntents.retrieve(id);
    if (intent.metadata?.source !== "zambia-store-checkout") {
      return {
        ok: false,
        status: "failed",
        error: "Ce paiement ne correspond pas à une commande ZAMBIA STORE.",
      };
    }
    if (intent.status !== "succeeded") {
      return {
        ok: false,
        status: "failed",
        error:
          "Le paiement par carte n'est pas encore confirmé. Finalisez le paiement puis réessayez.",
      };
    }
    const expectedChargeCents = getStripeChargeCents(expectedAmountCents);
    if (intent.amount !== expectedChargeCents) {
      return {
        ok: false,
        status: "failed",
        error: "Le montant payé ne correspond pas au total de la commande.",
      };
    }
    if ((intent.currency || "").toLowerCase() !== "eur") {
      return {
        ok: false,
        status: "failed",
        error: "Devise de paiement non prise en charge.",
      };
    }
    return { ok: true, status: "succeeded", paymentRef: intent.id };
  } catch (err) {
    console.error("[Stripe] Vérification PaymentIntent impossible:", err);
    return {
      ok: false,
      status: "failed",
      error: "Paiement carte introuvable ou invalide.",
    };
  }
}

export type StripeRefundResult =
  | { ok: true; refundId: string; alreadyRefunded?: boolean }
  | { ok: false; error: string };

/**
 * Déclenche un remboursement réel sur Stripe pour un PaymentIntent payé par carte.
 */
export async function refundStripePayment(
  paymentIntentId: string
): Promise<StripeRefundResult> {
  const id = paymentIntentId.trim();
  if (!id || !id.startsWith("pi_")) {
    return {
      ok: false,
      error: "Référence de paiement Stripe invalide pour le remboursement.",
    };
  }

  const stripe = getStripeClient();
  if (!stripe) {
    return {
      ok: false,
      error: "STRIPE_SECRET_KEY non configurée sur le serveur.",
    };
  }

  try {
    const refund = await stripe.refunds.create({
      payment_intent: id,
      reason: "requested_by_customer",
    });
    return { ok: true, refundId: refund.id };
  } catch (err: any) {
    const code = err?.code || err?.raw?.code;
    if (code === "charge_already_refunded") {
      return { ok: true, refundId: "already_refunded", alreadyRefunded: true };
    }
    console.error("[Stripe] Échec remboursement:", err?.message || err);
    return {
      ok: false,
      error:
        err?.message ||
        "Impossible d'émettre le remboursement Stripe. Vérifiez le Dashboard Stripe.",
    };
  }
}

/**
 * Vérifie côté serveur auprès de FeexPay qu'une référence Mobile Money est
 * bien SUCCESSFUL et couvre le montant recalculé de la commande.
 */
export async function verifyFeexPayPayment(
  reference: string,
  expectedAmountCents: number
): Promise<PaymentVerificationResult> {
  const ref = reference.trim();
  if (!ref) {
    return {
      ok: false,
      status: "failed",
      error: "Référence de paiement Mobile Money manquante.",
    };
  }

  const cfg = getFeexPayConfig();
  if (!cfg.configured) {
    return {
      ok: false,
      status: "unconfigured",
      error: "Le paiement Mobile Money n'est pas configuré sur ce serveur.",
    };
  }

  const result = await checkFeexPayStatus(ref);
  if (!result.ok) {
    return {
      ok: false,
      status: "pending",
      error:
        result.reason ||
        "Impossible de vérifier le paiement Mobile Money pour le moment. Veuillez réessayer.",
    };
  }
  if (result.status === "FAILED") {
    return {
      ok: false,
      status: "failed",
      error: "Le paiement Mobile Money a échoué ou a été annulé.",
    };
  }
  if (result.status !== "SUCCESSFUL") {
    return {
      ok: false,
      status: "pending",
      error:
        "Le paiement Mobile Money n'est pas encore confirmé. Validez sur votre téléphone puis réessayez.",
    };
  }
  if (typeof result.amount === "number" && result.amount > 0) {
    const expectedXof = eurCentsToXof(expectedAmountCents);
    if (Math.abs(result.amount - expectedXof) > 5) {
      return {
        ok: false,
        status: "failed",
        error: "Le montant Mobile Money payé ne correspond pas au total de la commande.",
      };
    }
  }
  return { ok: true, status: "succeeded", paymentRef: ref };
}
