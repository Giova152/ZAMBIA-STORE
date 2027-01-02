"use client";

import React, { Suspense, useState, useEffect } from "react";
import Link from "next/link";
import { COUNTRIES, getCountryName } from "@/lib/countries";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  CreditCard,
  Loader2,
  Lock,
  Minus,
  Plus,
  ShieldCheck,
  Smartphone,
  Tag,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { getDict } from "@/lib/i18n";
import {
  calculateDiscountCents,
  calculateShippingCents,
  formatPrice,
} from "@/lib/format";
import {
  calculatePromoDiscountCents,
  findActivePromoCode,
  normalizePromoCode,
} from "@/lib/promo-codes";
import { ConsumerStudyAnswer } from "@/types/store";
import { MastercardBadge, VisaBadge } from "@/components/PaymentIcons";
import { StripeCardForm } from "@/components/StripeCardForm";
import { FeexPayMomoForm } from "@/components/FeexPayMomoForm";

function CheckoutContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialPromo = searchParams.get("promo") || "";

  const {
    locale,
    settings,
    cart,
    cartSubtotalCents,
    currentUser,
    updateCartQuantity,
    clearCart,
    refreshCatalog,
  } = useStore();
  const t = getDict(locale);

  const defaultAddr = currentUser?.addresses?.[0];
  const [customerName, setCustomerName] = useState(currentUser?.fullName || "");
  const [customerEmail, setCustomerEmail] = useState(currentUser?.email || "");
  const [customerPhone, setCustomerPhone] = useState(currentUser?.phone || "");
  const [line1, setLine1] = useState(defaultAddr?.line1 || "");
  const [line2, setLine2] = useState(defaultAddr?.line2 || "");
  const [postalCode, setPostalCode] = useState(defaultAddr?.postalCode || "");
  const [city, setCity] = useState(defaultAddr?.city || "");
  const [country, setCountry] = useState(defaultAddr?.country || "Bénin");
  const [detectedCountry, setDetectedCountry] = useState<string | null>(null);

  // Détection automatique du pays depuis la région/IP (Vercel / Cloudflare)
  useEffect(() => {
    let mounted = true;
    const detectCountry = async () => {
      try {
        const res = await fetch("/api/country", { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          if (data.code && mounted) {
            setDetectedCountry(data.code);
            if (
              country === (defaultAddr?.country || "Bénin") ||
              country === "Bénin"
            ) {
              setCountry(data.code);
            }
          }
        }
      } catch {
        // Détection automatique indisponible : la valeur par défaut est conservée
      }
    };
    detectCountry();
    return () => {
      mounted = false;
    };
  }, []);

  // Promo code right inside checkout
  const [promoInput, setPromoInput] = useState(initialPromo);
  const [appliedPromo, setAppliedPromo] = useState(initialPromo);
  const [promoMsg, setPromoMsg] = useState("");

  // Payment method (FeexPay Mobile Money en priorité, Stripe carte, plus Virement)
  const [paymentMethod, setPaymentMethod] = useState<
    "stripe" | "feexpay_momo" | "bank_transfer_demo"
  >("feexpay_momo");
  const [stripePaymentIntentId, setStripePaymentIntentId] = useState<
    string | null
  >(null);

  // Optional consumer study
  const [motivation, setMotivation] = useState<ConsumerStudyAnswer["motivation"] | "">("");
  const [studyNote, setStudyNote] = useState("");
  const [studyConsent, setStudyConsent] = useState(false);

  const [processingStep, setProcessingStep] = useState<"" | "ssl" | "3ds" | "confirm">("");
  const [error, setError] = useState("");

  const matchedPromo = findActivePromoCode(settings.promoCodes, appliedPromo);
  const discountCents = matchedPromo
    ? calculatePromoDiscountCents(cartSubtotalCents, matchedPromo.discountPercent)
    : calculateDiscountCents(cartSubtotalCents, appliedPromo);
  const afterDiscount = cartSubtotalCents - discountCents;
  const shippingCents =
    afterDiscount === 0
      ? 0
      : afterDiscount >= settings.freeShippingThresholdCents
      ? 0
      : settings.standardShippingCents ?? calculateShippingCents(afterDiscount);
  const totalCents = Math.max(0, afterDiscount + shippingCents);

  if (cart.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="card-surface p-8">
          <h1 className="font-display text-2xl font-bold uppercase text-zinc-950">
            {locale === "fr" ? "Votre panier est vide" : "Your cart is empty"}
          </h1>
          <Link href="/catalogue" className="btn-primary mt-5">
            {locale === "fr" ? "Retour au vestiaire" : "Back to shop"}
          </Link>
        </div>
      </div>
    );
  }

  const motivations: Array<{
    id: ConsumerStudyAnswer["motivation"];
    labelFr: string;
    labelEn: string;
  }> = [
    { id: "style_quotidien", labelFr: "Renouveler mon style du quotidien", labelEn: "Refresh my daily wardrobe" },
    { id: "cadeau", labelFr: "Offrir un cadeau personnalisé", labelEn: "A personalized gift" },
    { id: "qualite_matiere", labelFr: "Qualité du coton & grammage vérifié", labelEn: "Cotton quality & verified GSM" },
    { id: "edition_limitee", labelFr: "Découvrir une édition capsule", labelEn: "Explore a capsule edition" },
    { id: "decouverte_marque", labelFr: "Soutenir & découvrir ZAMBIA STORE", labelEn: "Support & discover ZAMBIA STORE" },
  ];

  const handleApplyPromo = () => {
    const code = normalizePromoCode(promoInput);
    if (!code) return;
    const found = findActivePromoCode(settings.promoCodes, code);
    if (found) {
      setAppliedPromo(code);
      setPromoMsg(`✓ Code ${code} (-${found.discountPercent}%) appliqué`);
    } else {
      setPromoMsg("Code promo invalide ou inactif");
    }
  };

  const validateShippingFields = (): string | null => {
    if (
      customerName.trim().length < 2 ||
      !customerEmail.includes("@") ||
      line1.trim().length < 3 ||
      postalCode.trim().length < 2 ||
      city.trim().length < 2 ||
      country.trim().length < 2
    ) {
      return locale === "fr"
        ? "Veuillez d'abord renseigner vos coordonnées et votre adresse de livraison ci-dessus."
        : "Please complete your contact and shipping address fields above first.";
    }
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    // Paiement Stripe ou FeexPay géré directement dans le module dédié
    if (paymentMethod === "stripe") {
      if (!stripePaymentIntentId) {
        setError(
          locale === "fr"
            ? "Veuillez finaliser le paiement par carte bancaire."
            : "Please complete the card payment first."
        );
        return;
      }
      setProcessingStep("confirm");
      await createOrder({ stripePaymentIntentId });
      return;
    }

    if (paymentMethod === "feexpay_momo") {
      return;
    }

    try {
      // Virement bancaire
      setProcessingStep("ssl");
      await new Promise((r) => setTimeout(r, 500));

      setProcessingStep("3ds");
      const payRes = await fetch("/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amountCents: totalCents,
          currency: "EUR",
          method: paymentMethod,
          customerEmail: customerEmail.trim(),
        }),
      });
      if (!payRes.ok) {
        const payErr = await payRes.json();
        setError(payErr.error || "Paiement refusé.");
        setProcessingStep("");
        return;
      }

      setProcessingStep("confirm");
      await createOrder({});
    } catch {
      setError("Erreur réseau. Veuillez réessayer.");
      setProcessingStep("");
    }
  };

  async function createOrder(refs: {
    stripePaymentIntentId?: string;
    feexpayReference?: string;
  }) {
    // Create official order & decrement stock
    const resolvedMethod = refs.stripePaymentIntentId
      ? "stripe"
      : refs.feexpayReference
      ? "feexpay_momo"
      : paymentMethod;

    const payload = {
      userId: currentUser?.id,
      customerName: customerName.trim(),
      customerEmail: customerEmail.trim(),
      customerPhone: customerPhone.trim() || undefined,
      shippingAddress: {
        fullName: customerName.trim(),
        line1: line1.trim(),
        line2: line2.trim() || undefined,
        postalCode: postalCode.trim(),
        city: city.trim(),
        country: country.trim(),
      },
      items: cart.map((c) => ({
        variantId: c.variantId,
        quantity: c.quantity,
        customPrintText: c.customPrintText,
      })),
      promoCode: appliedPromo || undefined,
      paymentMethod: resolvedMethod,
      stripePaymentIntentId: refs.stripePaymentIntentId,
      feexpayReference: refs.feexpayReference,
      purchaseMotivation: motivation || undefined,
      consumerAnswer:
        motivation && studyConsent
          ? {
              motivation,
              note: studyNote.trim() || undefined,
              consentGiven: true as const,
            }
          : undefined,
    };

    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Erreur lors de la création de la commande.");
      setProcessingStep("");
      return;
    }

    clearCart();
    await refreshCatalog();
    router.push(`/confirmation/${data.order.trackingToken}`);
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
      {/* 3-Step Visual Checkout Stepper */}
      <ol className="mb-6 grid grid-cols-3 gap-1.5 rounded-2xl border border-zinc-200 bg-white/90 p-2 text-center text-[10px] font-bold backdrop-blur-md sm:gap-2 sm:p-2.5 sm:text-xs">
        <li className="flex items-center justify-center rounded-xl bg-emeraldBrand-100 px-1.5 py-2 leading-tight text-emeraldBrand-800">
          ✓ 1. {locale === "fr" ? "Panier" : "Cart"}
        </li>
        <li className="flex items-center justify-center rounded-xl bg-zinc-950 px-1.5 py-2 leading-tight text-white">
          2. {locale === "fr" ? "Livraison & Paiement" : "Shipping & Payment"}
        </li>
        <li className="flex items-center justify-center rounded-xl bg-zinc-100 px-1.5 py-2 leading-tight text-zinc-500">
          3. {locale === "fr" ? "Confirmation & Reçu" : "Receipt & Track"}
        </li>
      </ol>

      <h1 className="font-display text-3xl font-bold uppercase tracking-tight text-zinc-950">
        {t.checkout.title}
      </h1>

      <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-emeraldBrand-700/25 bg-emeraldBrand-100/80 p-4 text-xs font-medium text-emeraldBrand-800 backdrop-blur-sm">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
        <p>{t.checkout.sandboxBanner}</p>
      </div>

      {error && (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm font-medium text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-8 grid gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          {/* 1. Contact & Shipping */}
          <section className="card-surface p-4 sm:p-6">
            <h2 className="font-display text-lg font-bold uppercase text-zinc-950">
              1. {t.checkout.contactTitle}
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-xs font-bold text-zinc-800">
                  {locale === "fr" ? "Nom complet *" : "Full name *"}
                </label>
                <input
                  required
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="input-field mt-1"
                  placeholder="Amina Banda"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-zinc-800">E-mail *</label>
                <input
                  required
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  className="input-field mt-1"
                  placeholder="client@exemple.com"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-zinc-800">
                  {locale === "fr" ? "Téléphone" : "Phone"}
                </label>
                <input
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="input-field mt-1"
                  placeholder="+33 6 00 00 00 00"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-zinc-800">
                  {locale === "fr" ? "Pays *" : "Country *"}
                </label>
                <select
                  required
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="input-field mt-1"
                >
                  <option value="">
                    {locale === "fr" ? "Sélectionner un pays" : "Select a country"}
                  </option>
                  {COUNTRIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {locale === "fr" ? c.nameFr : c.nameEn} ({c.code})
                    </option>
                  ))}
                </select>
                {detectedCountry && detectedCountry !== country && (
                  <p className="mt-1 text-[10px] text-zinc-400">
                    {locale === "fr"
                      ? `Détecté automatiquement : ${getCountryName(
                          detectedCountry,
                          locale
                        )}`
                      : `Detected automatically: ${getCountryName(
                          detectedCountry,
                          locale
                        )}`}
                  </p>
                )}
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-zinc-800">
                  {locale === "fr" ? "Adresse de livraison *" : "Street address *"}
                </label>
                <input
                  required
                  type="text"
                  value={line1}
                  onChange={(e) => setLine1(e.target.value)}
                  className="input-field mt-1"
                  placeholder="Ex : Rue des Cocotiers, Haie Vive"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-zinc-800">
                  {locale === "fr" ? "Complément d'adresse" : "Apt / Floor"}
                </label>
                <input
                  type="text"
                  value={line2}
                  onChange={(e) => setLine2(e.target.value)}
                  className="input-field mt-1"
                  placeholder="Ex : Quartier, repère..."
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-zinc-800">
                    {locale === "fr" ? "Code postal / BP *" : "Postal code / PO Box *"}
                  </label>
                  <input
                    required
                    type="text"
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    className="input-field mt-1"
                    placeholder="Ex : 01 BP 1240"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-zinc-800">
                    {locale === "fr" ? "Ville *" : "City *"}
                  </label>
                  <input
                    required
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="input-field mt-1"
                    placeholder="Ex : Cotonou, Abidjan, Dakar..."
                  />
                </div>
              </div>
            </div>
          </section>

          {/* 2. Complete Interactive Payment Section */}
          <section className="card-surface p-4 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold uppercase text-zinc-950">
                2. {t.checkout.paymentTitle}
              </h2>
              <div className="flex items-center gap-1.5">
                <VisaBadge />
                <MastercardBadge />
              </div>
            </div>

            {/* Moyens de paiement officiels */}
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <button
                type="button"
                className={`rounded-xl border-2 p-4 text-left transition ${
                  paymentMethod === "feexpay_momo"
                    ? "border-zinc-950 bg-zinc-50 shadow-sm"
                    : "border-zinc-200 bg-white hover:border-zinc-400"
                }`}
                onClick={() => setPaymentMethod("feexpay_momo")}
              >
                <Smartphone className="mb-2 h-5 w-5 text-copper-600" />
                <p className="text-sm font-bold text-zinc-950">Mobile Money</p>
                <p className="mt-1 text-[11px] text-zinc-500">
                  MTN, Moov, Orange, Celtiis (FeexPay)
                </p>
              </button>

              <button
                type="button"
                className={`rounded-xl border-2 p-4 text-left transition ${
                  paymentMethod === "stripe"
                    ? "border-zinc-950 bg-zinc-50 shadow-sm"
                    : "border-zinc-200 bg-white hover:border-zinc-400"
                }`}
                onClick={() => setPaymentMethod("stripe")}
              >
                <CreditCard className="mb-2 h-5 w-5 text-emeraldBrand-700" />
                <p className="text-sm font-bold text-zinc-950">
                  {locale === "fr" ? "Carte bancaire" : "Card"}
                </p>
                <p className="mt-1 text-[11px] text-zinc-500">
                  Visa, Mastercard, CB
                </p>
              </button>

              <button
                type="button"
                className={`rounded-xl border-2 p-4 text-left transition ${
                  paymentMethod === "bank_transfer_demo"
                    ? "border-zinc-950 bg-zinc-50 shadow-sm"
                    : "border-zinc-200 bg-white hover:border-zinc-400"
                }`}
                onClick={() => setPaymentMethod("bank_transfer_demo")}
              >
                <Building2 className="mb-2 h-5 w-5 text-zinc-600" />
                <p className="text-sm font-bold text-zinc-950">
                  {locale === "fr" ? "Virement bancaire" : "Bank Transfer"}
                </p>
                <p className="mt-1 text-[11px] text-zinc-500">
                  UEMOA / SEPA / Instantané
                </p>
              </button>
            </div>

            {/* Stripe Card Payment Form */}
            {paymentMethod === "stripe" && (
              <StripeCardForm
                amountCents={totalCents}
                currency="eur"
                customerEmail={customerEmail}
                onSuccess={(paymentIntentId) => {
                  setStripePaymentIntentId(paymentIntentId);
                  setProcessingStep("confirm");
                  createOrder({ stripePaymentIntentId: paymentIntentId });
                }}
                onError={(msg) => setError(msg)}
                disabled={Boolean(processingStep)}
                label={formatPrice(Math.max(50, totalCents), locale)}
              />
            )}

            {/* Mobile Money via FeexPay */}
            {paymentMethod === "feexpay_momo" && (
              <FeexPayMomoForm
                amountCents={totalCents}
                customerName={customerName}
                customerEmail={customerEmail}
                locale={locale}
                disabled={Boolean(processingStep)}
                onBeforeInitiate={validateShippingFields}
                onSuccess={(feexpayReference) => {
                  setProcessingStep("confirm");
                  createOrder({ feexpayReference });
                }}
                onError={(msg) => setError(msg)}
              />
            )}

            {/* Bank Transfer Info (pilotée depuis /admin) */}
            {paymentMethod === "bank_transfer_demo" && (
              <div className="mt-5 rounded-2xl border border-zinc-200 bg-zinc-50/80 p-4 text-xs text-zinc-700 space-y-1.5">
                <p className="font-bold text-zinc-950">Coordonnées bancaires {settings.storeName}</p>
                <p>IBAN : <span className="font-mono font-semibold">{settings.bankIban}</span></p>
                <p>BIC : <span className="font-mono font-semibold">{settings.bankBic}</span></p>
                <p className="text-zinc-500">
                  Indiquez votre référence de commande en libellé. Votre commande passe en préparation dès réception.
                </p>
              </div>
            )}
          </section>

          {/* 3. Optional Consumer Study */}
          <section className="card-surface p-4 sm:p-6">
            <h2 className="font-display text-lg font-bold uppercase text-zinc-950">
              3. {t.checkout.studyTitle}
            </h2>
            <p className="mt-1 text-xs text-zinc-500">{t.checkout.studyDesc}</p>

            <div className="mt-4 flex flex-wrap gap-2">
              {motivations.map((mot) => (
                <button
                  key={mot.id}
                  type="button"
                  onClick={() => setMotivation(motivation === mot.id ? "" : mot.id)}
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                    motivation === mot.id
                      ? "border-zinc-950 bg-zinc-950 text-white"
                      : "border-zinc-300 bg-white text-zinc-800 hover:border-zinc-950"
                  }`}
                >
                  {locale === "fr" ? mot.labelFr : mot.labelEn}
                </button>
              ))}
            </div>

            {motivation && (
              <div className="mt-4 space-y-3 rounded-xl bg-zinc-50 p-4">
                <input
                  type="text"
                  maxLength={240}
                  value={studyNote}
                  onChange={(e) => setStudyNote(e.target.value)}
                  placeholder={
                    locale === "fr"
                      ? "Un mot supplémentaire ? (facultatif)"
                      : "Any extra note? (optional)"
                  }
                  className="input-field text-xs"
                />
                <label className="flex items-start gap-2 text-xs text-zinc-800">
                  <input
                    type="checkbox"
                    checked={studyConsent}
                    onChange={(e) => setStudyConsent(e.target.checked)}
                    className="mt-0.5 accent-copper-600"
                  />
                  <span>{t.checkout.studyConsent}</span>
                </label>
              </div>
            )}
          </section>
        </div>

        {/* Right Summary */}
        <aside className="lg:col-span-4">
          <div className="card-surface h-fit p-4 sm:p-6 lg:sticky lg:top-24">
            <h2 className="font-display text-lg font-bold uppercase text-zinc-950">
              {locale === "fr" ? "Votre commande" : "Your Order"} ({cart.length})
            </h2>

            <ul className="mt-4 divide-y divide-zinc-200 text-xs">
              {cart.map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-2 py-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold text-zinc-950">{item.productTitle}</p>
                    <p className="text-zinc-500">
                      {item.size} • {item.colorName}
                      {item.customPrintText ? ` • "${item.customPrintText}"` : ""}
                    </p>
                    <div className="mt-1.5 inline-flex items-center rounded-lg border border-zinc-200 bg-white">
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(item.id, item.quantity - 1)}
                        className="px-1.5 py-0.5 text-zinc-700 hover:bg-zinc-100"
                        aria-label="Diminuer la quantité"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-6 text-center text-[11px] font-bold">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(item.id, item.quantity + 1)}
                        className="px-1.5 py-0.5 text-zinc-700 hover:bg-zinc-100"
                        aria-label="Augmenter la quantité"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                  <span className="shrink-0 font-bold text-zinc-950">
                    {formatPrice(item.unitPriceCents * item.quantity, locale)}
                  </span>
                </li>
              ))}
            </ul>

            {/* Promo code — section dédiée et visible */}
            <div className="mt-5 rounded-xl border border-zinc-200 bg-zinc-50 p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                  {locale === "fr" ? "Code promo" : "Promo code"}
                </h3>
                {appliedPromo && (
                  <button
                    type="button"
                    onClick={() => {
                      setAppliedPromo("");
                      setPromoInput("");
                      setPromoMsg("");
                    }}
                    className="text-[10px] font-bold text-red-600 hover:text-red-700 underline"
                  >
                    {locale === "fr" ? "Supprimer" : "Remove"}
                  </button>
                )}
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <Tag className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-zinc-400" />
                  <input
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value)}
                    placeholder={locale === "fr" ? "ZAMBIA10, ATELIER15…" : "ZAMBIA10, ATELIER15…"}
                    className="input-field pl-9 text-xs"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleApplyPromo}
                  disabled={appliedPromo !== ""}
                  className="btn-primary min-h-0 px-4 py-2 text-xs uppercase tracking-wider"
                >
                  {locale === "fr" ? "Appliquer" : "Apply"}
                </button>
              </div>
              {promoMsg && (
                <p
                  className={`mt-2 text-[11px] font-semibold ${
                    appliedPromo
                      ? "text-emeraldBrand-700"
                      : "text-red-700"
                  }`}
                >
                  {promoMsg}
                </p>
              )}
              {appliedPromo && discountCents > 0 && (
                <p className="mt-1 text-[11px] font-bold text-zinc-900">
                  {locale === "fr"
                    ? `✓ ${appliedPromo} appliqué (-${formatPrice(discountCents, locale)})`
                    : `✓ ${appliedPromo} applied (-${formatPrice(discountCents, locale)})`}
                </p>
              )}
            </div>

            <dl className="mt-4 space-y-2 border-t border-zinc-200 pt-4 text-sm">
              <div className="flex justify-between">
                <dt className="text-zinc-600">{t.cart.subtotal}</dt>
                <dd className="font-semibold">{formatPrice(cartSubtotalCents, locale)}</dd>
              </div>
              {discountCents > 0 && (
                <div className="flex justify-between text-emeraldBrand-700">
                  <dt>{t.cart.discount} ({appliedPromo})</dt>
                  <dd className="font-semibold">-{formatPrice(discountCents, locale)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-zinc-600">{t.cart.shipping}</dt>
                <dd className="font-semibold">
                  {shippingCents === 0 ? t.cart.free : formatPrice(shippingCents, locale)}
                </dd>
              </div>
              <div className="flex justify-between border-t border-zinc-200 pt-3 text-base font-extrabold text-zinc-950">
                <dt>{t.cart.total}</dt>
                <dd>{formatPrice(totalCents, locale)}</dd>
              </div>
            </dl>

            {paymentMethod === "bank_transfer_demo" && (
              <button
                type="submit"
                disabled={Boolean(processingStep)}
                className="btn-primary mt-6 w-full py-3.5 uppercase tracking-wider"
              >
                <Lock className="h-4 w-4" />
                {locale === "fr"
                  ? `Confirmer (${formatPrice(totalCents, locale)})`
                  : `Confirm (${formatPrice(totalCents, locale)})`}
              </button>
            )}
          </div>
        </aside>
      </form>

      {/* Realistic Secure Payment Processing Modal */}
      {processingStep && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-3xl bg-white p-7 text-center shadow-2xl">
            <Loader2 className="mx-auto h-10 w-10 animate-spin text-emeraldBrand-700" />
            <h2 className="mt-4 font-display text-lg font-bold uppercase text-zinc-950">
              {processingStep === "ssl"
                ? locale === "fr"
                  ? "Connexion sécurisée SSL..."
                  : "Connecting via SSL..."
                : processingStep === "3ds"
                ? locale === "fr"
                  ? "Vérification sécurisée..."
                  : "Secure verification..."
                : locale === "fr"
                ? "Paiement autorisé ! Création du reçu..."
                : "Payment authorized! Generating receipt..."}
            </h2>
            <p className="mt-2 text-xs text-zinc-500">
              {locale === "fr"
                ? "Ne fermez pas cette page, votre commande ZAMBIA STORE est en cours de finalisation."
                : "Please do not close this page while we finalize your ZAMBIA STORE order."}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl px-4 py-12 text-sm">Chargement...</div>}>
      <CheckoutContent />
    </Suspense>
  );
}
