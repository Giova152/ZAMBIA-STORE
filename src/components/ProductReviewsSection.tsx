"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, Loader2, MessageSquare, Star } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { formatDate } from "@/lib/format";
import { ProductReview } from "@/types/store";

interface ProductReviewsSectionProps {
  productId: string;
  onSummaryChange?: (summary: { average: number; count: number }) => void;
}

export function ProductReviewsSection({
  productId,
  onSummaryChange,
}: ProductReviewsSectionProps) {
  const { locale, currentUser } = useStore();
  const isFr = locale === "fr";

  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [average, setAverage] = useState<number>(0);
  const [loading, setLoading] = useState(true);

  const [formOpen, setFormOpen] = useState(false);
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [authorName, setAuthorName] = useState(currentUser?.fullName || "");
  const [authorEmail, setAuthorEmail] = useState(currentUser?.email || "");
  const [title, setTitle] = useState("");
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  useEffect(() => {
    if (currentUser) {
      if (!authorName) setAuthorName(currentUser.fullName);
      if (!authorEmail) setAuthorEmail(currentUser.email);
    }
  }, [currentUser, authorName, authorEmail]);

  const loadReviews = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/reviews?productId=${encodeURIComponent(productId)}`,
        { cache: "no-store" }
      );
      if (!res.ok) return;
      const data = await res.json();
      setReviews(data.reviews || []);
      setAverage(data.average || 0);
      onSummaryChange?.({ average: data.average || 0, count: data.count || 0 });
    } catch {
      // Ignore network errors
    } finally {
      setLoading(false);
    }
  }, [productId, onSummaryChange]);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId,
          authorName: authorName.trim(),
          authorEmail: authorEmail.trim(),
          rating,
          title: title.trim(),
          comment: comment.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || (isFr ? "Impossible d'envoyer votre avis." : "Unable to submit review."));
        return;
      }

      setTitle("");
      setComment("");
      setRating(5);
      setFormOpen(false);

      if (data.publishedImmediately) {
        setSuccessMsg(
          isFr
            ? "Merci ! Votre avis d'achat vérifié est maintenant publié."
            : "Thank you! Your verified review is now published."
        );
        await loadReviews();
      } else {
        setSuccessMsg(
          isFr
            ? "Merci ! Votre avis a bien été envoyé et sera publié après validation par notre équipe."
            : "Thank you! Your review has been submitted and will be published after moderation."
        );
      }
    } catch {
      setError(isFr ? "Erreur réseau." : "Network error.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="avis" className="mt-14 border-t border-zinc-200 px-4 pt-10 sm:px-0">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-zinc-400">
            {isFr ? "Retours clients" : "Customer feedback"}
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold uppercase tracking-tight text-zinc-950">
            {isFr ? "Avis clients" : "Customer reviews"}
          </h2>
          {reviews.length > 0 && (
            <div className="mt-2 flex items-center gap-2 text-xs">
              <div className="flex items-center gap-0.5 text-amber-400">
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star
                    key={n}
                    className={`h-4 w-4 ${
                      n <= Math.round(average) ? "fill-current" : "text-zinc-300"
                    }`}
                  />
                ))}
              </div>
              <span className="font-bold text-zinc-950">{average.toFixed(1)}/5</span>
              <span className="text-zinc-500">
                ({reviews.length} {isFr ? "avis" : "reviews"})
              </span>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            setFormOpen((v) => !v);
            setError("");
            setSuccessMsg("");
          }}
          className="btn-secondary text-xs uppercase tracking-wider"
        >
          <MessageSquare className="h-3.5 w-3.5" />
          {formOpen
            ? isFr
              ? "Fermer le formulaire"
              : "Close form"
            : isFr
            ? "Donner mon avis"
            : "Write a review"}
        </button>
      </div>

      {successMsg && (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-emeraldBrand-700/25 bg-emeraldBrand-100/70 px-4 py-3 text-xs font-semibold text-emeraldBrand-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {formOpen && (
        <form
          onSubmit={handleSubmit}
          className="card-surface mt-6 space-y-4 p-5 sm:p-6"
        >
          <div>
            <p className="text-xs font-bold text-zinc-800">
              {isFr ? "Votre note *" : "Your rating *"}
            </p>
            <div className="mt-2 flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((n) => {
                const active = n <= (hoverRating || rating);
                return (
                  <button
                    key={n}
                    type="button"
                    onMouseEnter={() => setHoverRating(n)}
                    onMouseLeave={() => setHoverRating(0)}
                    onClick={() => setRating(n)}
                    className="p-1 transition hover:scale-110"
                    aria-label={`${n} étoile(s)`}
                  >
                    <Star
                      className={`h-6 w-6 ${
                        active ? "fill-amber-400 text-amber-400" : "text-zinc-300"
                      }`}
                    />
                  </button>
                );
              })}
              <span className="ml-2 text-xs font-bold text-zinc-700">{rating}/5</span>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-bold text-zinc-800">
                {isFr ? "Votre nom *" : "Your name *"}
              </label>
              <input
                required
                type="text"
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                className="input-field mt-1"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-zinc-800">
                {isFr ? "Votre e-mail * (pour vérifier l'achat)" : "Email * (to verify purchase)"}
              </label>
              <input
                required
                type="email"
                value={authorEmail}
                onChange={(e) => setAuthorEmail(e.target.value)}
                className="input-field mt-1"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-zinc-800">
              {isFr ? "Titre de votre avis *" : "Review title *"}
            </label>
            <input
              required
              type="text"
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="input-field mt-1"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-zinc-800">
              {isFr ? "Votre commentaire *" : "Your comment *"}
            </label>
            <textarea
              required
              rows={3}
              minLength={10}
              maxLength={1200}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="input-field mt-1 min-h-[96px]"
            />
          </div>

          {error && (
            <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="btn-primary text-xs uppercase tracking-wider"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {isFr ? "Publier mon avis" : "Submit review"}
          </button>
        </form>
      )}

      {/* Liste des avis */}
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        {loading ? (
          <div className="col-span-full py-8 text-center text-xs text-zinc-500">
            {isFr ? "Chargement des avis..." : "Loading reviews..."}
          </div>
        ) : reviews.length === 0 ? (
          <div className="col-span-full rounded-2xl border border-zinc-200 bg-white/80 p-8 text-center">
            <p className="text-sm font-semibold text-zinc-800">
              {isFr
                ? "Soyez le premier à partager votre avis sur cette pièce."
                : "Be the first to review this piece."}
            </p>
          </div>
        ) : (
          reviews.map((rev) => (
            <article
              key={rev.id}
              className="rounded-2xl border border-zinc-200/90 bg-white/95 p-5"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-0.5 text-amber-400">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        className={`h-3.5 w-3.5 ${
                          n <= rev.rating ? "fill-current" : "text-zinc-200"
                        }`}
                      />
                    ))}
                  </div>
                  <h3 className="mt-1.5 text-sm font-bold text-zinc-950">{rev.title}</h3>
                </div>
                {rev.verifiedPurchase && (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emeraldBrand-100 px-2.5 py-0.5 text-[10px] font-bold text-emeraldBrand-800">
                    <CheckCircle2 className="h-3 w-3" />
                    {isFr ? "Achat vérifié" : "Verified"}
                  </span>
                )}
              </div>

              <p className="mt-2 text-xs leading-relaxed text-zinc-600">{rev.comment}</p>

              <p className="mt-3 text-[11px] font-medium text-zinc-400">
                {rev.authorName} · {formatDate(rev.createdAt, locale)}
              </p>

              {rev.adminReply && (
                <div className="mt-3 rounded-xl border-l-2 border-copper-600 bg-zinc-50 px-3.5 py-2.5 text-xs text-zinc-700">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                    {isFr ? "Réponse ZAMBIA STORE" : "ZAMBIA STORE Reply"}
                  </p>
                  <p className="mt-1">{rev.adminReply}</p>
                </div>
              )}
            </article>
          ))
        )}
      </div>
    </section>
  );
}
