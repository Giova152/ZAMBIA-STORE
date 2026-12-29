"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AlertCircle, CheckCircle2, Loader2, ShoppingBag, X } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { formatPrice } from "@/lib/format";
import { findActivePromoCode } from "@/lib/promo-codes";

/**
 * Rappel discret de panier actif hors /panier et /commande
 */
export function CartRetargetingBanner() {
  const pathname = usePathname();
  const { locale, cart, cartCount, cartSubtotalCents, settings } = useStore();
  const [visible, setVisible] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [reminderEmail, setReminderEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);

  const isExcludedRoute =
    pathname.startsWith("/panier") ||
    pathname.startsWith("/commande") ||
    pathname.startsWith("/confirmation") ||
    pathname.startsWith("/zsadmin") ||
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

  const promoCode = settings.retargetingPromoCode || "ZAMBIA10";
  const promoDiscountPercent = findActivePromoCode(
    settings.promoCodes,
    promoCode
  )?.discountPercent ?? 10;
  const itemLabel =
    locale === "fr"
      ? cartCount > 1
        ? `${cartCount} articles`
        : "1 article"
      : cartCount > 1
      ? `${cartCount} items`
      : "1 item";

  const handleSendReminder = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = reminderEmail.trim();
    if (!cleanEmail) return;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setSendError(locale === "fr" ? "Adresse e-mail invalide." : "Invalid email address.");
      return;
    }

    setSendError(null);
    setSending(true);
    try {
      const res = await fetch("/api/retargeting", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: cleanEmail,
          itemCount: cartCount,
          subtotalCents: cartSubtotalCents,
          itemsSummary: cart.map((c) => `${c.quantity}x ${c.productTitle} (${c.size})`).join(", "),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.emailSent) {
        setSendError(
          data.error ||
            (locale === "fr"
              ? "Impossible d'envoyer l'e-mail de rappel. Réessayez plus tard."
              : "Unable to send the reminder email. Please try again later.")
        );
        return;
      }
      setSent(true);
    } catch {
      setSendError(
        locale === "fr"
          ? "Erreur réseau. Vérifiez votre connexion puis réessayez."
          : "Network error. Check your connection and try again."
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed bottom-20 right-4 z-40 w-[calc(100%-2rem)] max-w-[340px] rounded-2xl border border-zinc-200/90 bg-white/95 p-5 shadow-[0_20px_50px_-15px_rgba(0,0,0,0.22)] backdrop-blur-xl lg:bottom-6">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-zinc-950 text-white">
            <ShoppingBag className="h-4 w-4 stroke-[1.75]" />
          </span>
          <div className="leading-tight">
            <p className="text-xs font-bold tracking-tight text-zinc-950">
              {locale === "fr" ? "Votre panier vous attend" : "Your cart is waiting"}
            </p>
            <p className="mt-0.5 text-[11px] text-zinc-500">
              {itemLabel} ·{" "}
              <strong className="font-semibold text-zinc-900">
                {formatPrice(cartSubtotalCents, locale)}
              </strong>
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label={locale === "fr" ? "Fermer le rappel" : "Dismiss"}
          className="rounded-lg p-1 text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-900"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <p className="mt-3 text-xs leading-relaxed text-zinc-600">
        {locale === "fr"
          ? `Profitez de -${promoDiscountPercent} % sur votre commande avec le code `
          : `Enjoy ${promoDiscountPercent}% off your order with code `}
        <span className="rounded-md bg-zinc-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-zinc-950 ring-1 ring-zinc-200">
          {promoCode}
        </span>
      </p>

      <Link
        href={`/commande?promo=${encodeURIComponent(promoCode)}`}
        onClick={() => setDismissed(true)}
        className="mt-3.5 flex h-10 w-full items-center justify-center rounded-xl bg-zinc-950 text-xs font-semibold tracking-wide text-white transition hover:bg-zinc-800 active:scale-[0.98]"
      >
        {locale === "fr" ? "Finaliser ma commande" : "Complete checkout"}
      </Link>

      {/* Unified sleek email reminder box */}
      <div className="mt-3 border-t border-zinc-100 pt-3">
        {sent ? (
          <p className="flex items-start gap-1.5 text-[11px] font-medium text-emeraldBrand-700">
            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>
              {locale === "fr"
                ? `E-mail de rappel envoyé à ${reminderEmail.trim()}. Vérifiez aussi vos spams.`
                : `Reminder email sent to ${reminderEmail.trim()}. Check your spam folder too.`}
            </span>
          </p>
        ) : (
          <>
            <form
              onSubmit={handleSendReminder}
              className="flex items-center gap-1 rounded-xl border border-zinc-200 bg-zinc-50/70 p-1 transition focus-within:border-zinc-950 focus-within:bg-white"
            >
              <input
                type="email"
                required
                value={reminderEmail}
                onChange={(e) => {
                  setReminderEmail(e.target.value);
                  if (sendError) setSendError(null);
                }}
                placeholder={
                  locale === "fr" ? "M'envoyer mon panier par e-mail" : "Email me my cart"
                }
                aria-label={locale === "fr" ? "E-mail de rappel" : "Reminder email"}
                aria-invalid={Boolean(sendError)}
                disabled={sending}
                className="h-8 min-w-0 flex-1 bg-transparent px-2.5 text-base text-zinc-950 placeholder:text-zinc-400 focus:outline-none disabled:opacity-60 sm:text-[11px]"
              />
              <button
                type="submit"
                disabled={sending || !reminderEmail.trim()}
                className="inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-zinc-950 px-3 text-[11px] font-semibold text-white transition hover:bg-zinc-800 disabled:bg-zinc-200 disabled:text-zinc-400"
              >
                {sending && <Loader2 className="h-3 w-3 animate-spin" />}
                {locale === "fr" ? (sending ? "Envoi…" : "Envoyer") : sending ? "Sending…" : "Send"}
              </button>
            </form>
            {sendError && (
              <p
                role="alert"
                className="mt-2 flex items-start gap-1.5 text-[11px] font-medium leading-relaxed text-red-600"
              >
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{sendError}</span>
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}
