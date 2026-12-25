"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, BellRing, CheckCircle2, ShoppingBag, X } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { formatPrice } from "@/lib/format";

/**
 * Stratégie de communication & retargeting des prospects n'ayant pas finalisé leur achat :
 * - Détecte un panier actif lorsque le visiteur navigue hors /panier et /commande
 * - Propose de reprendre la commande en 1 clic avec offre ZAMBIA10 (-10%)
 * - Permet de recevoir un rappel par e-mail (avec consentement explicite) enregistré côté serveur
 */
export function CartRetargetingBanner() {
  const pathname = usePathname();
  const { locale, cart, cartCount, cartSubtotalCents, settings } = useStore();
  const [visible, setVisible] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [reminderEmail, setReminderEmail] = useState("");
  const [sent, setSent] = useState(false);

  const isExcludedRoute =
    pathname.startsWith("/panier") ||
    pathname.startsWith("/commande") ||
    pathname.startsWith("/confirmation") ||
    pathname.startsWith("/zsadmin");

  useEffect(() => {
    if (cartCount === 0 || isExcludedRoute || dismissed) {
      setVisible(false);
      return;
    }
    const timer = setTimeout(() => {
      setVisible(true);
    }, 3500);
    return () => clearTimeout(timer);
  }, [cartCount, isExcludedRoute, dismissed, pathname]);

  if (!settings.retargetingEnabled || !visible || cartCount === 0 || isExcludedRoute) return null;

  const handleSendReminder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reminderEmail.trim()) return;
    try {
      const res = await fetch("/api/retargeting", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: reminderEmail.trim(),
          itemCount: cartCount,
          subtotalCents: cartSubtotalCents,
          itemsSummary: cart.map((c) => `${c.quantity}x ${c.productTitle} (${c.size})`).join(", "),
        }),
      });
      if (res.ok) {
        setSent(true);
      }
    } catch {
      // Ignore silent failure
    }
  };

  return (
    <div className="fixed bottom-20 right-4 z-40 w-[calc(100%-2rem)] max-w-sm rounded-2xl border border-zinc-200 bg-white/95 p-4 shadow-2xl backdrop-blur-xl lg:bottom-6">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-copper-100 text-copper-700">
            <BellRing className="h-4 w-4" />
          </span>
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wide text-zinc-950">
              {locale === "fr" ? "Votre panier vous attend" : "Your cart is waiting"}
            </p>
            <p className="text-[11px] text-zinc-500">
              {cartCount} {locale === "fr" ? "article(s)" : "item(s)"} •{" "}
              <strong className="text-zinc-900">{formatPrice(cartSubtotalCents, locale)}</strong>
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Fermer le rappel"
          className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-900"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <p className="mt-2.5 text-xs text-zinc-600">
        {locale === "fr"
          ? "Finalisez votre commande maintenant et bénéficiez de -10 % avec le code "
          : "Complete your order now and enjoy 10% off with code "}
        <span className="rounded bg-zinc-950 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
          {settings.retargetingPromoCode || "ZAMBIA10"}
        </span>
      </p>

      <Link
        href={`/commande?promo=${encodeURIComponent(settings.retargetingPromoCode || "ZAMBIA10")}`}
        onClick={() => setDismissed(true)}
        className="btn-primary mt-3 w-full py-2.5 text-xs uppercase tracking-wider"
      >
        <ShoppingBag className="h-3.5 w-3.5" />
        {locale === "fr" ? "Reprendre ma commande" : "Resume checkout"}
        <ArrowRight className="h-3.5 w-3.5" />
      </Link>

      {/* Optional Email Reminder Opt-in */}
      <div className="mt-3 border-t border-zinc-200 pt-2.5">
        {sent ? (
          <p className="flex items-center gap-1.5 text-[11px] font-semibold text-emeraldBrand-700">
            <CheckCircle2 className="h-3.5 w-3.5" />
            {locale === "fr"
              ? "Rappel panier enregistré ! Votre sélection est sauvegardée."
              : "Cart reminder saved! Your selection is secured."}
          </p>
        ) : (
          <form onSubmit={handleSendReminder} className="flex gap-1.5">
            <input
              type="email"
              required
              value={reminderEmail}
              onChange={(e) => setReminderEmail(e.target.value)}
              placeholder={
                locale === "fr" ? "Recevoir mon panier par e-mail..." : "Email me my cart..."
              }
              className="input-field min-h-0 flex-1 py-1.5 text-[11px]"
            />
            <button
              type="submit"
              className="rounded-xl bg-zinc-100 px-3 py-1.5 text-[11px] font-bold text-zinc-900 hover:bg-zinc-200"
            >
              OK
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
