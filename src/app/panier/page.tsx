"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Minus, Plus, ShoppingBag, Tag, Trash2 } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { getDict } from "@/lib/i18n";
import {
  calculateDiscountCents,
  calculateShippingCents,
  formatPrice,
  getStyleLabel,
} from "@/lib/format";
import {
  calculatePromoDiscountCents,
  findActivePromoCode,
  normalizePromoCode,
} from "@/lib/promo-codes";
import { getProductMedia } from "@/lib/product-images";

export default function CartPage() {
  const {
    locale,
    settings,
    cart,
    cartSubtotalCents,
    updateCartQuantity,
    removeFromCart,
    products,
  } = useStore();
  const t = getDict(locale);
  const [promoInput, setPromoInput] = useState("");
  const [appliedPromo, setAppliedPromo] = useState("");
  const [promoError, setPromoError] = useState("");

  const matchedPromo = findActivePromoCode(settings.promoCodes, appliedPromo);
  const discountCents = matchedPromo
    ? calculatePromoDiscountCents(cartSubtotalCents, matchedPromo.discountPercent)
    : calculateDiscountCents(cartSubtotalCents, appliedPromo);
  const shippingCents = calculateShippingCents(cartSubtotalCents - discountCents);
  const totalCents = Math.max(0, cartSubtotalCents - discountCents + shippingCents);

  const handleApplyPromo = (e: React.FormEvent) => {
    e.preventDefault();
    const code = normalizePromoCode(promoInput);
    if (!code) return;
    const activePromo = findActivePromoCode(settings.promoCodes, code);
    const existsInSettings = settings.promoCodes.some(
      (promo) => normalizePromoCode(promo.code) === code
    );
    if (activePromo || (!existsInSettings && calculateDiscountCents(10000, code) > 0)) {
      setAppliedPromo(code);
      setPromoError("");
    } else {
      setPromoError(
        locale === "fr" ? "Code promo invalide ou inactif." : "Invalid or inactive promo code."
      );
    }
  };

  if (cart.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <div className="card-surface p-10">
          <ShoppingBag className="mx-auto h-12 w-12 text-zinc-300" />
          <h1 className="mt-4 font-display text-2xl font-bold uppercase text-zinc-950">
            {t.cart.empty}
          </h1>
          <p className="mt-2 text-sm text-zinc-600">
            {locale === "fr"
              ? "Configurez un tee-shirt classique, oversize ou polo pour commencer."
              : "Configure a classic, oversize, or polo garment to get started."}
          </p>
          <Link href="/catalogue" className="btn-primary mt-6">
            {t.cart.continueShopping}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <h1 className="font-display text-3xl font-bold uppercase tracking-tight text-zinc-950">
        {t.cart.title}
      </h1>

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          {cart.map((item) => {
            const prod = products.find((p) => p.id === item.productId);
            const media = getProductMedia(
              prod || { id: item.productId, category: "classique", title: item.productTitle },
              item.colorId
            );
            return (
              <div
                key={item.id}
                className="card-surface flex flex-col gap-4 p-4 sm:flex-row sm:items-center"
              >
                <Link
                  href={`/produit/${item.productSlug}`}
                  className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-[#F4F4F5]"
                >
                  <img
                    src={media.front}
                    alt={item.productTitle}
                    className="h-full w-full object-cover"
                  />
                </Link>

                <div className="flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <Link
                        href={`/produit/${item.productSlug}`}
                        className="font-display text-base font-bold text-zinc-950 hover:text-copper-600"
                      >
                        {item.productTitle}
                      </Link>
                      <p className="mt-0.5 text-xs text-zinc-600">
                        {getStyleLabel(item.style, locale)} • {item.material} •{" "}
                        {locale === "fr" ? "Taille" : "Size"} <strong>{item.size}</strong>
                      </p>
                    </div>
                    <p className="text-sm font-extrabold text-zinc-950">
                      {formatPrice(item.unitPriceCents * item.quantity, locale)}
                    </p>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-zinc-600">
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        className="h-3.5 w-3.5 rounded-full border border-black/15"
                        style={{ backgroundColor: item.colorHex }}
                      />
                      {item.colorName}
                    </span>
                    <span className="text-zinc-400">SKU: {item.sku}</span>
                    {item.customPrintText && (
                      <span className="rounded bg-copper-100 px-2 py-0.5 font-bold text-copper-700">
                        Flocage : « {item.customPrintText} »
                      </span>
                    )}
                  </div>

                  <div className="mt-3 flex items-center justify-between">
                    <div className="inline-flex items-center rounded-xl border border-zinc-200 bg-white">
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(item.id, item.quantity - 1)}
                        className="p-2 text-zinc-900 hover:text-copper-600"
                        aria-label="Diminuer"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-8 text-center text-xs font-bold">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(item.id, item.quantity + 1)}
                        className="p-2 text-zinc-900 hover:text-copper-600"
                        aria-label="Augmenter"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeFromCart(item.id)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:text-red-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      {t.cart.remove}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <aside className="lg:col-span-4">
          <div className="card-surface p-6">
            <h2 className="font-display text-lg font-bold uppercase text-zinc-950">
              {locale === "fr" ? "Récapitulatif" : "Order Summary"}
            </h2>

            {appliedPromo ? (
              <div className="mt-4 flex items-center justify-between gap-2 rounded-xl border border-emeraldBrand-700/20 bg-emeraldBrand-100/50 px-3 py-2.5">
                <div className="flex min-w-0 items-center gap-2">
                  <Tag className="h-3.5 w-3.5 shrink-0 text-emeraldBrand-700" />
                  <span className="truncate font-mono text-xs font-bold uppercase tracking-wider text-zinc-950">
                    {appliedPromo}
                  </span>
                  {discountCents > 0 && (
                    <span className="shrink-0 text-xs font-semibold text-emeraldBrand-700">
                      -{formatPrice(discountCents, locale)}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setAppliedPromo("");
                    setPromoInput("");
                    setPromoError("");
                  }}
                  className="shrink-0 rounded-lg px-2 py-1 text-[11px] font-semibold text-zinc-600 transition hover:bg-white hover:text-red-600"
                >
                  {locale === "fr" ? "Retirer" : "Remove"}
                </button>
              </div>
            ) : (
              <form
                onSubmit={handleApplyPromo}
                className="mt-4 flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white p-1 transition focus-within:border-zinc-950 focus-within:ring-2 focus-within:ring-zinc-950/10"
              >
                <div className="relative flex min-w-0 flex-1 items-center">
                  <Tag className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-zinc-400" />
                  <input
                    type="text"
                    value={promoInput}
                    onChange={(e) => {
                      setPromoInput(e.target.value.toUpperCase());
                      if (promoError) setPromoError("");
                    }}
                    placeholder={locale === "fr" ? "Code promo" : "Promo code"}
                    aria-label={locale === "fr" ? "Code promo" : "Promo code"}
                    className="h-9 w-full min-w-0 bg-transparent pl-8 pr-2 text-base font-medium uppercase tracking-wide text-zinc-950 placeholder:normal-case placeholder:tracking-normal placeholder:text-zinc-400 focus:outline-none sm:text-xs"
                  />
                </div>
                <button
                  type="submit"
                  disabled={!promoInput.trim()}
                  className="h-9 shrink-0 rounded-lg bg-zinc-950 px-3.5 text-[11px] font-bold uppercase tracking-wider text-white transition hover:bg-emeraldBrand-700 disabled:cursor-not-allowed disabled:bg-zinc-200 disabled:text-zinc-400"
                >
                  {t.cart.apply}
                </button>
              </form>
            )}
            {promoError && !appliedPromo && (
              <p className="mt-1.5 text-[11px] font-medium text-red-600">{promoError}</p>
            )}

            <dl className="mt-5 space-y-2.5 border-t border-zinc-200 pt-4 text-sm">
              <div className="flex justify-between">
                <dt className="text-zinc-600">{t.cart.subtotal}</dt>
                <dd className="font-semibold">{formatPrice(cartSubtotalCents, locale)}</dd>
              </div>
              {discountCents > 0 && (
                <div className="flex justify-between text-emeraldBrand-700">
                  <dt>{t.cart.discount}</dt>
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

            <Link
              href={
                appliedPromo ? `/commande?promo=${encodeURIComponent(appliedPromo)}` : "/commande"
              }
              className="btn-primary mt-6 w-full py-3.5 uppercase tracking-wider"
            >
              {t.cart.checkout}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
