"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Elements,
  CardElement,
  useStripe,
  useElements,
} from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";

const stripePromise = loadStripe(
  process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!
);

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
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [clientSecretError, setClientSecretError] = useState("");

  // Créer la PaymentIntent côté serveur au montage
  const createPaymentIntent = useCallback(async () => {
    try {
      const res = await fetch("/api/payments/stripe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amountCents,
          currency: currency || "eur",
          customerEmail,
          metadata: { store: "zambia-store" },
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setClientSecretError(err.error || "Impossible de créer le paiement.");
        return;
      }
      const data = await res.json();
      setClientSecret(data.clientSecret ?? null);
    } catch (err: any) {
      setClientSecretError(err.message || "Erreur réseau Stripe.");
    }
  }, [amountCents, currency, customerEmail]);

  useEffect(() => {
    if (!clientSecret && !clientSecretError) {
      createPaymentIntent();
    }
  }, [createPaymentIntent, clientSecret, clientSecretError]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements || !clientSecret) return;

    setProcessing(true);
    setErrorMessage("");

    try {
      const { error } = await stripe.confirmCardPayment(clientSecret, {
        payment_method: {
          card: elements.getElement(CardElement)!,
          billing_details: {
            email: customerEmail,
          },
        },
      });

      if (error) {
        setErrorMessage(error.message || "Paiement refusé.");
        setProcessing(false);
        return;
      }

      // Paiement réussi
      onSuccess(
        (error as any)?.paymentIntent?.id ||
        (stripe as any)._clientSecret ||
        clientSecret
      );
    } catch (err: any) {
      setErrorMessage(err.message || "Erreur lors du paiement.");
      setProcessing(false);
    }
  };

  if (!stripe) {
    return null;
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {clientSecretError && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700">
          {clientSecretError}
        </div>
      )}
      {!clientSecretError && clientSecret && (
        <>
          <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
            <label className="text-xs font-bold text-zinc-800 block mb-2">
              {label || "Carte bancaire (Stripe)"}
            </label>
            <CardElement
              options={{
                style: {
                  base: {
                    fontSize: "16px",
                    color: "#0f172a",
                    fontFamily: '"Inter Variable", Inter, system-ui, -apple-system, "Segoe UI", sans-serif',
                    "::placeholder": {
                      color: "#94a3b8",
                    },
                  },
                  invalid: {
                    color: "#dc2626",
                    iconColor: "#dc2626",
                  },
                },
              }}
              className="w-full min-h-[44px] rounded-xl border border-zinc-300/90 bg-white/95 px-3.5 py-2.5 text-zinc-950 placeholder:text-zinc-400 focus:border-zinc-950 focus:outline-none focus:ring-2 focus:ring-zinc-950/10"
            />
          </div>
          <button
            type="submit"
            disabled={processing || disabled}
            className="btn-primary w-full py-3 uppercase tracking-wider"
          >
            {processing
              ? "Paiement en cours…"
              : label ? `Payer ${label}` : "Payer par carte"}
          </button>
          {errorMessage && (
            <div className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-700">
              {errorMessage}
            </div>
          )}
        </>
      )}
      {!clientSecret && !clientSecretError && (
        <div className="flex items-center justify-center py-4 text-sm text-zinc-500">
          Préparation du paiement…
        </div>
      )}
    </form>
  );
}

export function StripeCardForm(props: StripeCardFormProps) {
  if (!process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
        Stripe n'est pas configuré. Ajoutez <code>NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY</code> et <code>STRIPE_SECRET_KEY</code> dans les variables d'environnement.
      </div>
    );
  }

  return (
    <Elements stripe={stripePromise}>
      <StripeCardElement {...props} />
    </Elements>
  );
}
