"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Lock,
  RefreshCw,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import {
  DEFAULT_EUR_TO_XOF_RATE,
  FEEXPAY_OPERATORS,
  FeexPayOperator,
  FeexPayOperatorCode,
  translateFeexPayReason,
} from "@/lib/feexpay";

interface FeexPayMomoFormProps {
  amountCents: number;
  customerName: string;
  customerEmail: string;
  locale: string;
  disabled?: boolean;
  onBeforeInitiate?: () => string | null;
  onSuccess: (feexpayReference: string) => void;
  onError: (message: string) => void;
}

const COUNTRIES_LIST: Array<{ code: FeexPayOperator["countryCode"]; name: string; dial: string }> = [
  { code: "BJ", name: "Bénin", dial: "+229" },
  { code: "CI", name: "Côte d'Ivoire", dial: "+225" },
  { code: "TG", name: "Togo", dial: "+228" },
  { code: "SN", name: "Sénégal", dial: "+221" },
  { code: "CG", name: "Congo", dial: "+242" },
];

export function FeexPayMomoForm({
  amountCents,
  customerName,
  customerEmail,
  locale,
  disabled,
  onBeforeInitiate,
  onSuccess,
  onError,
}: FeexPayMomoFormProps) {
  const isFr = locale === "fr";
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [rateXof, setRateXof] = useState<number>(DEFAULT_EUR_TO_XOF_RATE);

  const [selectedCountry, setSelectedCountry] = useState<FeexPayOperator["countryCode"]>("BJ");
  const [operatorCode, setOperatorCode] = useState<FeexPayOperatorCode>("mtn");
  const [phoneInput, setPhoneInput] = useState("");

  const [phase, setPhase] = useState<"idle" | "initiating" | "pending" | "success">("idle");
  const [pendingRef, setPendingRef] = useState<string | null>(null);
  const [paymentUrl, setPaymentUrl] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState("");
  const [localError, setLocalError] = useState("");

  const pollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pollAttemptsRef = useRef<number>(0);

  // Charger la config publique FeexPay (disponibilité + taux XOF)
  useEffect(() => {
    let active = true;
    fetch("/api/payments/feexpay", { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => {
        if (!active) return;
        setConfigured(Boolean(data.configured));
        if (typeof data.rateXof === "number" && data.rateXof > 0) {
          setRateXof(data.rateXof);
        }
      })
      .catch(() => {
        if (active) setConfigured(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Nettoyer le polling si le composant est démonté
  useEffect(() => {
    return () => {
      if (pollTimerRef.current) clearInterval(pollTimerRef.current);
    };
  }, []);

  const countryOperators = useMemo(
    () => FEEXPAY_OPERATORS.filter((o) => o.countryCode === selectedCountry),
    [selectedCountry]
  );

  const activeOperator = useMemo(
    () =>
      countryOperators.find((o) => o.code === operatorCode) || countryOperators[0],
    [countryOperators, operatorCode]
  );

  const minApplied = useMemo(
    () => Math.round(((amountCents / 100) * rateXof) / 5) * 5 < 100,
    [amountCents, rateXof]
  );

  const amountXof = useMemo(() => {
    const raw = (amountCents / 100) * rateXof;
    return Math.max(100, Math.round(raw / 5) * 5);
  }, [amountCents, rateXof]);

  const formattedXof = useMemo(
    () => new Intl.NumberFormat("fr-FR").format(amountXof) + " FCFA",
    [amountXof]
  );

  const handleSelectCountry = (code: FeexPayOperator["countryCode"]) => {
    setSelectedCountry(code);
    const firstOp = FEEXPAY_OPERATORS.find((o) => o.countryCode === code);
    if (firstOp) setOperatorCode(firstOp.code);
    setLocalError("");
  };

  const stopPolling = () => {
    if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  };

  const checkStatusOnce = async (reference: string) => {
    try {
      const res = await fetch(
        `/api/payments/feexpay?reference=${encodeURIComponent(reference)}`,
        { cache: "no-store" }
      );
      if (!res.ok) return;
      const data = await res.json();

      if (data.status === "SUCCESSFUL") {
        stopPolling();
        setPhase("success");
        setStatusMessage(
          isFr
            ? "Paiement Mobile Money confirmé. Finalisation de votre commande..."
            : "Mobile Money payment confirmed. Finalizing your order..."
        );
        onSuccess(reference);
      } else if (data.status === "FAILED") {
        stopPolling();
        setPhase("idle");
        setPendingRef(null);
        const msg = translateFeexPayReason(data.reason, isFr);
        setLocalError(msg);
        onError(msg);
      }
    } catch {
      // Réessai silencieux au prochain tick
    }
  };

  const startPolling = (reference: string) => {
    stopPolling();
    pollAttemptsRef.current = 0;
    pollTimerRef.current = setInterval(() => {
      pollAttemptsRef.current += 1;
      if (pollAttemptsRef.current > 35) {
        stopPolling();
        setStatusMessage(
          isFr
            ? "Délai d'attente dépassé. Si vous venez de valider sur votre téléphone, cliquez sur « Vérifier le statut »."
            : "Waiting timed out. If you just approved on your phone, click 'Check status'."
        );
        return;
      }
      checkStatusOnce(reference);
    }, 3000);
  };

  const handleInitiatePayment = async () => {
    setLocalError("");
    onError("");

    if (onBeforeInitiate) {
      const validationErr = onBeforeInitiate();
      if (validationErr) {
        setLocalError(validationErr);
        onError(validationErr);
        return;
      }
    }

    const cleanDigits = phoneInput.replace(/\D/g, "");
    if (cleanDigits.length < 8) {
      const msg = isFr
        ? "Veuillez saisir un numéro Mobile Money valide (sans indicatif ou complet)."
        : "Please enter a valid Mobile Money phone number.";
      setLocalError(msg);
      return;
    }

    setPhase("initiating");
    try {
      const res = await fetch("/api/payments/feexpay", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amountCents,
          operator: activeOperator.code,
          phoneNumber: phoneInput.trim(),
          customerName: customerName.trim() || "Client ZAMBIA",
          customerEmail: customerEmail.trim(),
          description: `ZAMBIA STORE - ${formattedXof}`,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPhase("idle");
        const msg = translateFeexPayReason(data.error, isFr);
        setLocalError(msg);
        onError(msg);
        return;
      }

      setPendingRef(data.reference);
      setPaymentUrl(data.paymentUrl || null);

      if (data.status === "SUCCESSFUL") {
        setPhase("success");
        onSuccess(data.reference);
        return;
      }

      setPhase("pending");
      setStatusMessage(
        isFr
          ? `Demande envoyée sur +${activeOperator.dialCode} ${phoneInput.trim()} (${activeOperator.label}). Validez avec votre code PIN sur votre téléphone.`
          : `Request sent to +${activeOperator.dialCode} ${phoneInput.trim()} (${activeOperator.label}). Approve with your PIN on your phone.`
      );
      startPolling(data.reference);
    } catch {
      setPhase("idle");
      const msg = isFr
        ? "Erreur réseau lors de la connexion à FeexPay."
        : "Network error while connecting to FeexPay.";
      setLocalError(msg);
      onError(msg);
    }
  };

  if (configured === null) {
    return (
      <div className="mt-5 flex items-center gap-2.5 rounded-2xl border border-zinc-200 bg-zinc-50/80 p-5 text-xs text-zinc-500">
        <Loader2 className="h-4 w-4 animate-spin text-zinc-700" />
        <span>
          {isFr
            ? "Initialisation du module Mobile Money FeexPay..."
            : "Initializing FeexPay Mobile Money..."}
        </span>
      </div>
    );
  }

  if (!configured) {
    return (
      <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-900">
        <div className="flex items-start gap-2.5">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <div>
            <p className="font-bold">
              {isFr
                ? "Paiement Mobile Money momentanément indisponible"
                : "Mobile Money payment temporarily unavailable"}
            </p>
            <p className="mt-1 text-amber-800/90">
              {isFr
                ? "Veuillez régler par carte bancaire ou virement bancaire en attendant l'activation du compte Mobile Money."
                : "Please pay by card or bank transfer while Mobile Money is being activated."}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-5 space-y-4 rounded-2xl border border-zinc-200 bg-zinc-50/80 p-4 sm:p-5">
      {/* En-tête montant XOF + badge FeexPay */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200/80 pb-3">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-zinc-950 text-white">
            <Smartphone className="h-4 w-4" />
          </span>
          <div>
            <p className="text-xs font-bold text-zinc-950">Mobile Money via FeexPay</p>
            <p className="text-[11px] text-zinc-500">
              {isFr ? "Débit sécurisé en Franc CFA (XOF)" : "Secure West & Central Africa XOF payment"}
            </p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-sm font-extrabold text-zinc-950">{formattedXof}</p>
          <p className="text-[10px] text-zinc-500">
            {minApplied
              ? isFr
                ? "Minimum Mobile Money : 100 FCFA"
                : "Mobile Money minimum: 100 FCFA"
              : `1 € = ${rateXof.toFixed(3)} FCFA`}
          </p>
        </div>
      </div>

      {/* État d'attente de validation sur le téléphone */}
      {phase === "pending" && pendingRef ? (
        <div className="space-y-4 rounded-xl border border-zinc-200 bg-white p-4">
          <div className="flex items-start gap-3">
            <Loader2 className="mt-0.5 h-5 w-5 shrink-0 animate-spin text-copper-600" />
            <div className="space-y-1">
              <p className="text-sm font-bold text-zinc-950">
                {isFr ? "Validation en attente sur votre téléphone" : "Awaiting approval on your phone"}
              </p>
              <p className="text-xs leading-relaxed text-zinc-600">{statusMessage}</p>
              <p className="font-mono text-[11px] text-zinc-400">Réf. {pendingRef}</p>
            </div>
          </div>

          {paymentUrl && (
            <a
              href={paymentUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-zinc-300 bg-zinc-50 px-4 py-2.5 text-xs font-bold text-zinc-900 transition hover:bg-zinc-100"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              {isFr ? "Ouvrir la page de confirmation FeexPay" : "Open FeexPay confirmation page"}
            </a>
          )}

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => checkStatusOnce(pendingRef)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-950 px-4 py-2 text-xs font-bold text-white transition hover:bg-zinc-800"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              {isFr ? "Vérifier le statut" : "Check status"}
            </button>
            <button
              type="button"
              onClick={() => {
                stopPolling();
                setPhase("idle");
                setPendingRef(null);
                setStatusMessage("");
              }}
              className="rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-600 transition hover:bg-zinc-100"
            >
              {isFr ? "Modifier le numéro" : "Change number"}
            </button>
          </div>
        </div>
      ) : phase === "success" ? (
        <div className="flex items-center gap-3 rounded-xl border border-emeraldBrand-700/30 bg-emeraldBrand-100/70 p-4 text-xs font-semibold text-emeraldBrand-800">
          <CheckCircle2 className="h-5 w-5 shrink-0" />
          <span>{statusMessage || (isFr ? "Paiement confirmé !" : "Payment confirmed!")}</span>
        </div>
      ) : (
        <>
          {/* 1. Pays */}
          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
              {isFr ? "Pays Mobile Money" : "Mobile Money Country"}
            </label>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {COUNTRIES_LIST.map((c) => (
                <button
                  key={c.code}
                  type="button"
                  onClick={() => handleSelectCountry(c.code)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                    selectedCountry === c.code
                      ? "border-zinc-950 bg-zinc-950 text-white"
                      : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400"
                  }`}
                >
                  {c.name} ({c.dial})
                </button>
              ))}
            </div>
          </div>

          {/* 2. Opérateur */}
          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
              {isFr ? "Opérateur" : "Network"}
            </label>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {countryOperators.map((op) => (
                <button
                  key={op.code}
                  type="button"
                  onClick={() => {
                    setOperatorCode(op.code);
                    setLocalError("");
                  }}
                  className={`rounded-xl border-2 px-3 py-2.5 text-xs font-bold transition ${
                    activeOperator.code === op.code
                      ? "border-copper-600 bg-white text-copper-700 shadow-xs"
                      : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400"
                  }`}
                >
                  {op.label}
                </button>
              ))}
            </div>
          </div>

          {/* 3. Numéro Mobile Money */}
          <div>
            <label className="text-xs font-bold text-zinc-800">
              {isFr
                ? `Numéro ${activeOperator.label} *`
                : `${activeOperator.label} phone number *`}
            </label>
            <div className="mt-1.5 flex overflow-hidden rounded-xl border border-zinc-300 bg-white focus-within:border-zinc-950 focus-within:ring-2 focus-within:ring-zinc-950/10">
              <span className="flex items-center border-r border-zinc-200 bg-zinc-100 px-3 text-xs font-bold text-zinc-700">
                +{activeOperator.dialCode}
              </span>
              <input
                type="tel"
                inputMode="tel"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                placeholder={activeOperator.placeholder}
                className="w-full bg-transparent px-3 py-2.5 text-sm text-zinc-950 outline-none placeholder:text-zinc-400"
              />
            </div>
          </div>

          {localError && (
            <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-medium text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{localError}</span>
            </div>
          )}

          {/* Bouton déclencher le paiement FeexPay */}
          <button
            type="button"
            disabled={disabled || phase === "initiating"}
            onClick={handleInitiatePayment}
            className="btn-primary w-full py-3.5 text-sm disabled:opacity-60"
          >
            {phase === "initiating" ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                {isFr ? "Envoi de la demande FeexPay..." : "Sending FeexPay request..."}
              </>
            ) : (
              <>
                <Lock className="h-4 w-4" />
                {isFr
                  ? `Payer ${formattedXof} avec ${activeOperator.label}`
                  : `Pay ${formattedXof} with ${activeOperator.label}`}
              </>
            )}
          </button>

          <p className="flex items-center justify-center gap-1.5 text-[11px] text-zinc-500">
            <ShieldCheck className="h-3.5 w-3.5 text-emeraldBrand-700" />
            {isFr
              ? "Confirmation directe par code PIN sur votre téléphone via FeexPay."
              : "Direct PIN confirmation on your phone powered by FeexPay."}
          </p>
        </>
      )}
    </div>
  );
}
