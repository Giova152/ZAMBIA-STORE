/**
 * Client officiel FeexPay API v2 pour paiements Mobile Money (Afrique de l'Ouest & Centrale).
 * Documentation : https://docs.feexpay.me
 *
 * Variables d'environnement serveur :
 *  - FEEXPAY_API_KEY       : Clé API privée FeexPay (Bearer token, préfixe test_key_ en sandbox)
 *  - FEEXPAY_SHOP_ID       : Identifiant public de votre boutique FeexPay (shop)
 *  - FEEXPAY_MODE          : "live" | "sandbox" (auto-détecté si la clé commence par test_key_)
 *  - FEEXPAY_EUR_TO_XOF    : Taux EUR -> FCFA (par défaut 655.957, parité fixe officielle)
 */

export type FeexPayOperatorCode =
  | "mtn"
  | "moov"
  | "celtiis_bj"
  | "mtn_ci"
  | "orange_ci"
  | "moov_ci"
  | "togocom_tg"
  | "moov_tg"
  | "orange_sn"
  | "free_sn"
  | "mtn_cg";

export interface FeexPayOperator {
  code: FeexPayOperatorCode;
  label: string;
  countryCode: "BJ" | "CI" | "TG" | "SN" | "CG";
  countryName: string;
  dialCode: string;
  placeholder: string;
}

export const FEEXPAY_OPERATORS: FeexPayOperator[] = [
  // Bénin (+229)
  {
    code: "mtn",
    label: "MTN MoMo",
    countryCode: "BJ",
    countryName: "Bénin",
    dialCode: "229",
    placeholder: "01 97 00 00 00",
  },
  {
    code: "moov",
    label: "Moov Money",
    countryCode: "BJ",
    countryName: "Bénin",
    dialCode: "229",
    placeholder: "01 95 00 00 00",
  },
  {
    code: "celtiis_bj",
    label: "Celtiis Cash",
    countryCode: "BJ",
    countryName: "Bénin",
    dialCode: "229",
    placeholder: "01 40 00 00 00",
  },
  // Côte d'Ivoire (+225)
  {
    code: "mtn_ci",
    label: "MTN MoMo",
    countryCode: "CI",
    countryName: "Côte d'Ivoire",
    dialCode: "225",
    placeholder: "05 00 00 00 00",
  },
  {
    code: "orange_ci",
    label: "Orange Money",
    countryCode: "CI",
    countryName: "Côte d'Ivoire",
    dialCode: "225",
    placeholder: "07 00 00 00 00",
  },
  {
    code: "moov_ci",
    label: "Moov Money",
    countryCode: "CI",
    countryName: "Côte d'Ivoire",
    dialCode: "225",
    placeholder: "01 00 00 00 00",
  },
  // Togo (+228)
  {
    code: "togocom_tg",
    label: "Mixx by Yas (TMoney)",
    countryCode: "TG",
    countryName: "Togo",
    dialCode: "228",
    placeholder: "90 00 00 00",
  },
  {
    code: "moov_tg",
    label: "Moov Money",
    countryCode: "TG",
    countryName: "Togo",
    dialCode: "228",
    placeholder: "99 00 00 00",
  },
  // Sénégal (+221)
  {
    code: "orange_sn",
    label: "Orange Money",
    countryCode: "SN",
    countryName: "Sénégal",
    dialCode: "221",
    placeholder: "77 000 00 00",
  },
  {
    code: "free_sn",
    label: "Free Money",
    countryCode: "SN",
    countryName: "Sénégal",
    dialCode: "221",
    placeholder: "76 000 00 00",
  },
  // Congo (+242)
  {
    code: "mtn_cg",
    label: "MTN MoMo",
    countryCode: "CG",
    countryName: "Congo",
    dialCode: "242",
    placeholder: "06 000 00 00",
  },
];

export const DEFAULT_EUR_TO_XOF_RATE = 655.957;

export function getEurToXofRate(): number {
  const envRate = Number(process.env.FEEXPAY_EUR_TO_XOF);
  return Number.isFinite(envRate) && envRate > 0 ? envRate : DEFAULT_EUR_TO_XOF_RATE;
}

/**
 * Convertit un montant en centimes d'euro en FCFA (XOF), arrondi à l'entier supérieur par palier de 5 FCFA.
 */
export function eurCentsToXof(amountCents: number): number {
  const eur = amountCents / 100;
  const rawXof = eur * getEurToXofRate();
  return Math.max(100, Math.round(rawXof / 5) * 5);
}

/**
 * Traduit les codes d'erreur techniques renvoyés par FeexPay / les opérateurs Mobile Money
 * en messages clairs et compréhensibles pour le client.
 */
export function translateFeexPayReason(rawReason?: string, isFr = true): string {
  const fallback = isFr
    ? "Le paiement Mobile Money n'a pas pu aboutir. Vérifiez votre numéro, votre opérateur et votre solde, puis réessayez."
    : "The Mobile Money payment could not be completed. Please check your number, network, and balance, then try again.";

  if (!rawReason || !rawReason.trim()) return fallback;
  const code = rawReason.trim().toUpperCase();

  if (code.includes("PAYER_NOT_FOUND") || code.includes("USER_NOT_FOUND") || code.includes("ACCOUNT_NOT_FOUND")) {
    return isFr
      ? "Ce numéro n'est pas reconnu sur cet opérateur Mobile Money. Vérifiez le numéro saisi ou changez d'opérateur."
      : "This phone number is not registered on the selected Mobile Money network. Please check the number or operator.";
  }
  if (code.includes("NOT_ENOUGH_FUNDS") || code.includes("INSUFFICIENT") || code.includes("LOW_BALANCE")) {
    return isFr
      ? "Solde Mobile Money insuffisant pour régler ce montant."
      : "Insufficient Mobile Money balance for this amount.";
  }
  if (code.includes("REJECTED") || code.includes("CANCELLED") || code.includes("DECLINED") || code.includes("REFUSED")) {
    return isFr
      ? "Le paiement a été annulé ou refusé sur votre téléphone."
      : "The payment was cancelled or declined on your phone.";
  }
  if (code.includes("EXPIRED") || code.includes("TIMEOUT") || code.includes("TIMED_OUT")) {
    return isFr
      ? "Le délai de validation a expiré. Relancez le paiement et confirmez avec votre code PIN sur votre téléphone."
      : "The confirmation request expired. Please retry and approve promptly with your PIN.";
  }
  if (code.includes("LIMIT") || code.includes("QUOTA")) {
    return isFr
      ? "Plafond de transaction Mobile Money atteint. Essayez un autre compte ou le paiement par carte bancaire."
      : "Mobile Money transaction limit reached. Please try another account or card payment.";
  }
  if (code.includes("PIN")) {
    return isFr
      ? "Code PIN Mobile Money incorrect. Veuillez réessayer."
      : "Incorrect Mobile Money PIN. Please try again.";
  }
  if (code.includes("INVALID_PHONE") || code.includes("PHONE")) {
    return isFr
      ? "Format de numéro Mobile Money invalide pour cet opérateur."
      : "Invalid Mobile Money phone number format for this network.";
  }
  // Si c'est un code technique en MAJUSCULES_AVEC_UNDERSCORES, on ne l'affiche jamais brut au client
  if (/^[A-Z0-9_ -]+$/.test(rawReason.trim())) {
    return fallback;
  }
  return rawReason.trim();
}

export function getFeexPayConfig() {
  const apiKey = process.env.FEEXPAY_API_KEY?.trim() || "";
  const shopId = process.env.FEEXPAY_SHOP_ID?.trim() || "";
  const explicitMode = process.env.FEEXPAY_MODE?.trim().toLowerCase();
  const isSandbox =
    explicitMode === "sandbox" || (!explicitMode && apiKey.startsWith("test_key_"));

  const baseUrl =
    process.env.FEEXPAY_API_URL?.trim() ||
    (isSandbox ? "https://sandbox-api.feexpay.me" : "https://api-v2.feexpay.me");

  return {
    configured: Boolean(apiKey && shopId),
    apiKey,
    shopId,
    mode: isSandbox ? ("sandbox" as const) : ("live" as const),
    baseUrl: baseUrl.replace(/\/$/, ""),
  };
}

/**
 * Normalise le numéro Mobile Money en chiffres uniquement avec l'indicatif pays.
 */
export function normalizeFeexPayPhone(rawPhone: string, dialCode: string): string {
  const digits = rawPhone.replace(/\D/g, "").replace(/^00/, "");
  if (digits.startsWith(dialCode)) {
    return digits;
  }
  return `${dialCode}${digits}`;
}

export interface FeexPayRequestToPayInput {
  operator: FeexPayOperatorCode;
  amountXof: number;
  phoneNumber: string;
  firstName: string;
  lastName: string;
  email: string;
  description: string;
  callbackInfo?: string;
}

export interface FeexPayRequestToPayResult {
  ok: boolean;
  reference?: string;
  status?: "PENDING" | "SUCCESSFUL" | "FAILED";
  paymentUrl?: string;
  error?: string;
}

export async function initiateFeexPayPayment(
  input: FeexPayRequestToPayInput
): Promise<FeexPayRequestToPayResult> {
  const cfg = getFeexPayConfig();
  if (!cfg.configured) {
    return {
      ok: false,
      error: "Service Mobile Money (FeexPay) non configuré sur le serveur.",
    };
  }

  const endpoint = `${cfg.baseUrl}/api/transactions/public/requesttopay/${input.operator}`;

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${cfg.apiKey}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        shop: cfg.shopId,
        amount: input.amountXof,
        currency: "XOF",
        phoneNumber: input.phoneNumber,
        first_name: input.firstName,
        last_name: input.lastName,
        email: input.email,
        description: input.description,
        callback_info: input.callbackInfo || "",
      }),
    });

    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;

    if (!res.ok) {
      const msg =
        (typeof data.message === "string" && data.message) ||
        (typeof data.error === "string" && data.error) ||
        `FeexPay a retourné une erreur (${res.status}).`;
      return { ok: false, error: msg };
    }

    const reference =
      (typeof data.reference === "string" && data.reference) ||
      (typeof data.order_id === "string" && data.order_id) ||
      undefined;

    const rawStatus = String(data.status || "PENDING").toUpperCase();
    const status =
      rawStatus === "SUCCESSFUL" || rawStatus === "SUCCESS"
        ? "SUCCESSFUL"
        : rawStatus === "FAILED" || rawStatus === "CANCELLED"
        ? "FAILED"
        : "PENDING";

    const paymentUrl =
      typeof data.payment_url === "string" ? data.payment_url : undefined;

    if (!reference) {
      return {
        ok: false,
        error: "Référence de transaction FeexPay absente dans la réponse.",
      };
    }

    return { ok: true, reference, status, paymentUrl };
  } catch (err) {
    console.error("[FeexPay] Erreur réseau requesttopay:", err);
    return {
      ok: false,
      error: "Impossible de joindre FeexPay. Veuillez réessayer dans un instant.",
    };
  }
}

export interface FeexPayStatusResult {
  ok: boolean;
  reference: string;
  status: "PENDING" | "SUCCESSFUL" | "FAILED";
  reason?: string;
  amount?: number;
}

export async function checkFeexPayStatus(reference: string): Promise<FeexPayStatusResult> {
  const cfg = getFeexPayConfig();
  if (!cfg.configured) {
    return {
      ok: false,
      reference,
      status: "FAILED",
      reason: "FeexPay non configuré",
    };
  }

  const endpoint = `${cfg.baseUrl}/api/transactions/public/single/status/${encodeURIComponent(
    reference
  )}`;

  try {
    const res = await fetch(endpoint, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${cfg.apiKey}`,
        Accept: "application/json",
      },
      cache: "no-store",
    });

    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok) {
      return {
        ok: false,
        reference,
        status: "PENDING",
        reason: typeof data.message === "string" ? data.message : undefined,
      };
    }

    const rawStatus = String(data.status || "PENDING").toUpperCase();
    const status =
      rawStatus === "SUCCESSFUL" || rawStatus === "SUCCESS"
        ? "SUCCESSFUL"
        : rawStatus === "FAILED" || rawStatus === "CANCELLED" || rawStatus === "EXPIRED"
        ? "FAILED"
        : "PENDING";

    return {
      ok: true,
      reference,
      status,
      reason: typeof data.reason === "string" ? data.reason : undefined,
      amount:
        typeof data.amount === "number"
          ? data.amount
          : typeof data.amount === "string" && data.amount.trim() !== "" &&
            Number.isFinite(Number(data.amount))
          ? Number(data.amount)
          : undefined,
    };
  } catch (err) {
    console.error("[FeexPay] Erreur vérification statut:", err);
    return {
      ok: false,
      reference,
      status: "PENDING",
    };
  }
}
