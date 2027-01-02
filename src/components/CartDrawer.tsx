"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, Truck, X } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { formatPrice, getStyleLabel } from "@/lib/format";
import { getProductMedia } from "@/lib/product-images";

const FREE_SHIPPING_THRESHOLD = 8000;

export function CartDrawer() {
  const {
    locale,
    settings,
    cart,
    cartCount,
    cartSubtotalCents,
    cartDrawerOpen,
    setCartDrawerOpen,
    updateCartQuantity,
    removeFromCart,
    products,
  } = useStore();

  if (!cartDrawerOpen) return null;

  const threshold = settings.freeShippingThresholdCents || FREE_SHIPPING_THRESHOLD;
  const remainingCents = Math.max(0, threshold - cartSubtotalCents);
  const progressPct = Math.min(100, Math.round((cartSubtotalCents / Math.max(1, threshold)) * 100));

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-zinc-950/50 backdrop-blur-xs transition-opacity"
        onClick={() => setCartDrawerOpen(false)}
      />

      {/* Drawer Panel */}
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-copper-500/10 px-5 py-4">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-copper-600" />
            <h2 className="font-display text-lg font-bold tracking-tight text-zinc-950">
              {locale === "fr" ? "Votre panier" : "Your cart"} ({cartCount})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setCartDrawerOpen(false)}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#FDF3EC] text-zinc-700 transition hover:bg-copper-500/15"
            aria-label="Fermer le panier"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Free shipping progress bar */}
        <div className="border-b border-copper-500/10 bg-[#FFF9F5] px-5 py-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-zinc-800">
            <Truck className="h-4 w-4 shrink-0 text-emeraldBrand-700" />
            {remainingCents === 0 ? (
              <span className="text-emeraldBrand-700">
                {locale === "fr"
                  ? "Livraison standard offerte débloquée !"
                  : "Free standard shipping unlocked!"}
              </span>
            ) : (
              <span>
                {locale === "fr"
                  ? `Plus que ${formatPrice(remainingCents, locale)} pour la livraison offerte`
                  : `Add ${formatPrice(remainingCents, locale)} more for free shipping`}
              </span>
            )}
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-zinc-200">
            <div
              className="h-full rounded-full bg-emeraldBrand-700 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Cart items */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {cart.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <ShoppingBag className="h-12 w-12 text-zinc-300" />
              <p className="mt-3 font-display text-base font-bold text-zinc-900">
                {locale === "fr" ? "Votre panier est vide" : "Your cart is empty"}
              </p>
              <button
                type="button"
                onClick={() => setCartDrawerOpen(false)}
                className="btn-primary mt-5 text-xs"
              >
                {locale === "fr" ? "Explorer le vestiaire" : "Explore the collection"}
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-zinc-200">
              {cart.map((item) => {
                const prod = products.find((p) => p.id === item.productId);
                const media = getProductMedia(
                  prod || { id: item.productId, category: "classique", title: item.productTitle },
                  item.colorId
                );
                return (
                  <li key={item.id} className="flex gap-3.5 py-4">
                    <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-zinc-100">
                      <img
                        src={media.front}
                        alt={item.productTitle}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          href={`/produit/${item.productSlug}`}
                          onClick={() => setCartDrawerOpen(false)}
                          className="truncate text-sm font-bold text-zinc-950 hover:text-copper-600"
                        >
                          {item.productTitle}
                        </Link>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.id)}
                          className="text-zinc-400 hover:text-red-600"
                          aria-label="Supprimer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <p className="mt-0.5 text-[11px] text-zinc-600">
                        {item.size} • {item.colorName} • {getStyleLabel(item.style, locale)}
                      </p>
                      {item.customPrintText && (
                        <p className="mt-1 inline-block rounded bg-copper-100 px-1.5 py-0.5 text-[10px] font-bold text-copper-700">
                          Flocage : {item.customPrintText}
                        </p>
                      )}
                      <div className="mt-2.5 flex items-center justify-between">
                        <div className="inline-flex items-center rounded-lg border border-zinc-200">
                          <button
                            type="button"
                            onClick={() => updateCartQuantity(item.id, item.quantity - 1)}
                            className="px-2 py-1 text-zinc-700 hover:bg-zinc-100"
                            aria-label="Diminuer"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="w-7 text-center text-xs font-bold">{item.quantity}</span>
                          <button
                            type="button"
                            onClick={() => updateCartQuantity(item.id, item.quantity + 1)}
                            className="px-2 py-1 text-zinc-700 hover:bg-zinc-100"
                            aria-label="Augmenter"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                        <span className="text-sm font-bold text-zinc-950">
                          {formatPrice(item.unitPriceCents * item.quantity, locale)}
                        </span>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Footer */}
        {cart.length > 0 && (
          <div className="space-y-3 border-t border-copper-500/10 bg-[#FFF9F5] p-5">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium text-zinc-600">
                {locale === "fr" ? "Sous-total" : "Subtotal"}
              </span>
              <span className="font-display text-lg font-bold text-zinc-950">
                {formatPrice(cartSubtotalCents, locale)}
              </span>
            </div>
            <Link
              href="/commande"
              onClick={() => setCartDrawerOpen(false)}
              className="btn-primary w-full"
            >
              {locale === "fr" ? "Commander maintenant" : "Checkout now"}
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/panier"
              onClick={() => setCartDrawerOpen(false)}
              className="block text-center text-xs font-semibold text-zinc-600 hover:text-zinc-950"
            >
              {locale === "fr" ? "Voir le panier complet & code promo" : "View full cart & promo code"}
            </Link>
          </div>
        )}
      </aside>
    </div>
  );
}
