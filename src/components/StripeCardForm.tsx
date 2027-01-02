"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Elements,
  CardElement,
  useStripe,
  useElements,
} from "@stripe/react-stripe-js";
import { loadStripe, Stripe } from "@stripe/stripe-js";
import { Loader2, Lock } from "lucide-react";

const stripeCache = new Map<string, Promise<Stripe | null>>();

function getStripePromise(publishableKey: string): Promise<Stripe | null> {
  let cached = stripeCache.get(publishableKey);
  if (!cached) {
    cached = loadStripe(publishableKey);
    stripeCache.set(publishableKey, cached);
  }
  return cached;
}

interface StripeCardFormProps {
  amountCents: number;
  currency?: string;
  customerEmail?: string;
  onSuccess: (paymentIntentId: string) => void;
  onError: (message: string) => void;
  disabled?: boolean;
  label?: string;
}

function StripeCardElement({
  onSuccess,
  onError,
  amountCents,
  currency,
  customerEmail,
  disabled,
  label,
}: StripeCardFormProps) {
  const stripe = useStripe();
  const elements = useElements();
  const chargeCents = Math.max(50, Math.round(amountCents));
  const minApplied = Math.round(amountCents) < 50;
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [intentAmountCents, setIntentAmountCents] = useState<number | null>(null);
  const [processing, setProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [clientSecretError, setClientSecretError] = useState("");

  const createPaymentIntent = useCallback(async () => {
    try {
      setClientSecretError("");
      const res = await fetch("/api/payments/stripe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amountCents: chargeCents,
          currency: currency || "eur",
          customerEmail: customerEmail?.trim() || undefined,
          metadata: { store: "zambia-store" },
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setClientSecretError(
          err.error || "Impossible d'initialiser le paiement par carte."
        );
        return;
      }
      const data = await res.json();
      setClientSecret(data.clientSecret ?? null);
      setIntentAmountCents(chargeCents);
    } catch (err: any) {
      setClientSecretError(err.message || "Erreur réseau lors du paiement.");
    }
  }, [chargeCents, currency, customerEmail]);

  useEffect(() => {
    if ((!clientSecret || intentAmountCents !== chargeCents) && !clientSecretError) {
      createPaymentIntent();
    }
  }, [createPaymentIntent, clientSecret, intentAmountCents, chargeCents, clientSecretError]);

  const handlePay = async () => {
    if (!stripe || !elements || !clientSecret) return;
    const cardElement = elements.getElement(CardElement);
    if (!cardElement) return;

    setProcessing(true);
    setErrorMessage("");

    try {
      const { error, paymentIntent } = await stripe.confirmCardPayment(
        clientSecret,
        {
          payment_method: {
            card: cardElement,
            billing_details: customerEmail?.trim()
              ? { email: customerEmail.trim() }
              : undefined,
          },
        }
      );

      if (error) {
        const msg = error.message || "Paiement refusé.";
        setErrorMessage(msg);
        onError(msg);
        setProcessing(false);
        return;
      }

      if (paymentIntent?.id) {
        onSuccess(paymentIntent.id);
      } else {
        onSuccess(clientSecret.split("_secret_")[0]);
      }
    } catch (err: any) {
      const msg = err.message || "Erreur lors du paiement.";
      setErrorMessage(msg);
      onError(msg);
      setProcessing(false);
    }
  };

  if (clientSecretError) {
    return (
      <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-xs font-medium text-red-700">
        {clientSecretError}
      </div>
    );
  }

  if (!stripe || !clientSecret) {
    return (
      <div className="mt-4 flex items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-zinc-50 py-6 text-xs text-zinc-500">
        <Loader2 className="h-4 w-4 animate-spin" />
        <span>Préparation du paiement sécurisé…</span>
      </div>
    );
  }

  return (
    <div className="mt-4 space-y-3">
      <div className="rounded-xl border border-zinc-200 bg-white p-4">
        <label className="mb-2 block text-xs font-bold text-zinc-800">
          Informations de carte bancaire
        </label>
        {minApplied && (
          <p className="mb-2 text-[11px] font-medium text-amber-800">
            Minimum carte bancaire (Stripe) appliqué : 330 FCFA (0,50 €)
          </p>
        )}
        <div className="rounded-xl border border-zinc-300/90 bg-white px-3.5 py-3 transition focus-within:border-zinc-950 focus-within:ring-2 focus-within:ring-zinc-950/10">
          <CardElement
            options={{
              hidePostalCode: true,
              style: {
                base: {
                  fontSize: "15px",
                  color: "#09090b",
                  fontFamily:
                    'Inter, system-ui, -apple-system, "Segoe UI", sans-serif',
                  "::placeholder": {
                    color: "#a1a1aa",
                  },
                },
                invalid: {
                  color: "#dc2626",
                  iconColor: "#dc2626",
                },
              },
            }}
          />
        </div>
      </div>

      {errorMessage && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
          {errorMessage}
        </div>
      )}

      <button
        type="button"
        onClick={handlePay}
        disabled={processing || disabled}
        className="btn-primary w-full py-3 uppercase tracking-wider"
      >
        {processing ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Paiement en cours…</span>
          </>
        ) : (
          <>
            <Lock className="h-4 w-4" />
            <span>{label ? `Payer ${label}` : "Payer par carte"}</span>
          </>
        )}
      </button>
    </div>
  );
}

export function StripeCardForm(props: StripeCardFormProps) {
  const envKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || "";
  const [publishableKey, setPublishableKey] = useState<string>(envKey);
  const [loadingConfig, setLoadingConfig] = useState<boolean>(!envKey);
  const [unavailable, setUnavailable] = useState<boolean>(false);

  useEffect(() => {
    if (envKey) return;
    let active = true;
    fetch("/api/payments/stripe", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active) return;
        if (data?.configured && data?.publishableKey) {
          setPublishableKey(data.publishableKey);
        } else {
          setUnavailable(true);
        }
      })
      .catch(() => {
        if (active) setUnavailable(true);
      })
      .finally(() => {
        if (active) setLoadingConfig(false);
      });
    return () => {
      active = false;
    };
  }, [envKey]);

  if (loadingConfig) {
    return (
      <div className="mt-4 flex items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-zinc-50 py-6 text-xs text-zinc-500">
        <Loader2 className="h-4 w-4 animate-spin" />
        <span>Chargement du module de paiement…</span>
      </div>
    );
  }

  if (unavailable || !publishableKey) {
    return (
      <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
        <p className="font-semibold">
          Le paiement par carte bancaire est temporairement indisponible.
        </p>
        <p className="mt-1 text-amber-800/80">
          Vous pouvez finaliser votre commande par Mobile Money ou virement bancaire.
        </p>
      </div>
    );
  }

  return (
    <Elements stripe={getStripePromise(publishableKey)}>
      <StripeCardElement {...props} />
    </Elements>
  );
}
