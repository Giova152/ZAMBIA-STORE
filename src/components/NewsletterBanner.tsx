"use client";

import React, { useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { useStore } from "@/context/StoreContext";

export function NewsletterBanner() {
  const { locale } = useStore();
  const isFr = locale === "fr";

  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!consent) {
      setError(
        isFr
          ? "Veuillez cocher la case pour confirmer votre inscription."
          : "Please check the box to confirm your subscription."
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), consent: true }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        setError(
          data?.error ||
            (isFr
              ? "Impossible de finaliser l'inscription."
              : "Could not complete subscription.")
        );
        return;
      }
      setSuccess(true);
      setEmail("");
      setConsent(false);
    } catch {
      setError(
        isFr
          ? "Erreur réseau. Veuillez réessayer."
          : "Network error. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="mx-auto max-w-7xl px-4 pb-14 pt-4 sm:px-6">
      <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#B54322] via-[#9C2E16] to-[#5E170D] px-6 py-12 text-center text-white shadow-[0_24px_60px_-20px_rgba(94,23,13,0.45)] sm:px-12 sm:py-16">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-12 -top-12 h-52 w-52 rounded-full border-[18px] border-white/10"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-16 -left-16 h-48 w-48 rounded-full bg-white/5 blur-2xl"
        />

        <div className="relative mx-auto max-w-xl">
          <h2 className="font-display text-2xl font-bold leading-tight tracking-tight sm:text-4xl">
            {isFr
              ? "Votre prochaine pièce signature vous attend"
              : "Your next signature piece awaits"}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-white/85 sm:text-base">
            {isFr
              ? "Nouvelles capsules, réassorts et coulisses de notre atelier, directement dans votre boîte mail."
              : "New capsules, restocks and behind-the-scenes from our studio, straight to your inbox."}
          </p>

          {success ? (
            <div className="mx-auto mt-8 inline-flex items-center gap-2 rounded-full bg-white/15 px-5 py-3 text-sm font-semibold text-white backdrop-blur-sm">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" />
              <span>
                {isFr
                  ? "Merci ! Vous êtes bien inscrit à la newsletter ZAMBIA STORE."
                  : "Thank you! You are subscribed to the ZAMBIA STORE newsletter."}
              </span>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mx-auto mt-8 max-w-md">
              <div className="flex items-center rounded-full bg-white p-1.5 shadow-lg">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={isFr ? "Votre adresse email" : "Your email address"}
                  aria-label={isFr ? "Votre adresse email" : "Your email address"}
                  className="min-w-0 flex-1 bg-transparent px-4 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full bg-obsidian-950 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-copper-700 disabled:opacity-60"
                >
                  {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  {isFr ? "S'abonner" : "Subscribe"}
                </button>
              </div>

              <label className="mt-4 flex cursor-pointer items-start justify-center gap-2.5 text-left text-xs text-white/85">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 rounded border-white/40 bg-white accent-obsidian-950"
                />
                <span>
                  {isFr
                    ? "J'accepte de recevoir la newsletter. Désinscription possible à tout moment."
                    : "I agree to receive the newsletter. Unsubscribe at any time."}
                </span>
              </label>

              {error && (
                <p className="mt-3 text-xs font-semibold text-amber-200">{error}</p>
              )}
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
