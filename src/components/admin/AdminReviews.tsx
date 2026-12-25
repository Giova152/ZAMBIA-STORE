"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { CheckCircle2, Eye, EyeOff, Loader2, Star, Trash2 } from "lucide-react";
import { formatDate } from "@/lib/format";
import { Product, ProductReview, ReviewStatus } from "@/types/store";
import { useAdminUI } from "@/components/admin/AdminUIProvider";

export function AdminReviews() {
  const { toast, confirmAction } = useAdminUI();
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | ReviewStatus>("all");
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      setReviews(data.reviews || []);
      setProducts(data.products || []);
      const drafts: Record<string, string> = {};
      for (const r of (data.reviews || []) as ProductReview[]) {
        drafts[r.id] = r.adminReply || "";
      }
      setReplyDrafts(drafts);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const productTitleById = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of products) map.set(p.id, p.title);
    return map;
  }, [products]);

  const filtered = useMemo(
    () => (filter === "all" ? reviews : reviews.filter((r) => r.status === filter)),
    [reviews, filter]
  );

  const moderateReview = async (
    reviewId: string,
    status: ReviewStatus,
    adminReply?: string
  ) => {
    setBusyId(reviewId);
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "moderate_review",
          reviewId,
          status,
          adminReply,
        }),
      });
      if (res.ok) {
        await loadData();
        toast.success("Avis mis à jour.");
      } else {
        toast.error("Impossible de mettre à jour cet avis.");
      }
    } finally {
      setBusyId(null);
    }
  };

  const deleteReview = async (reviewId: string) => {
    const ok = await confirmAction({
      title: "Supprimer cet avis",
      description: "Cette action est définitive.",
      confirmLabel: "Supprimer",
      danger: true,
    });
    if (!ok) return;
    setBusyId(reviewId);
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "delete_review", reviewId }),
      });
      if (res.ok) {
        await loadData();
        toast.success("Avis supprimé.");
      } else {
        toast.error("Impossible de supprimer cet avis.");
      }
    } finally {
      setBusyId(null);
    }
  };

  const counts = {
    all: reviews.length,
    pending: reviews.filter((r) => r.status === "pending").length,
    published: reviews.filter((r) => r.status === "published").length,
    hidden: reviews.filter((r) => r.status === "hidden").length,
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16 text-sm text-zinc-500">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        Chargement des avis clients...
      </div>
    );
  }

  return (
    <div className="font-admin space-y-5">
      {/* Filtres */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: "all", label: `Tous (${counts.all})` },
              { id: "pending", label: `En attente (${counts.pending})` },
              { id: "published", label: `Publiés (${counts.published})` },
              { id: "hidden", label: `Masqués (${counts.hidden})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                filter === tab.id
                  ? "border-zinc-950 bg-zinc-950 text-white"
                  : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Liste */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-zinc-200 bg-white p-10 text-center text-sm text-zinc-500">
          Aucun avis dans cette catégorie.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((rev) => {
            const isBusy = busyId === rev.id;
            const statusBadge =
              rev.status === "published"
                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                : rev.status === "pending"
                ? "bg-amber-50 text-amber-700 border-amber-200"
                : "bg-zinc-100 text-zinc-600 border-zinc-200";

            return (
              <div
                key={rev.id}
                className="rounded-xl border border-zinc-200/90 bg-white p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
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
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${statusBadge}`}
                      >
                        {rev.status === "published"
                          ? "Publié"
                          : rev.status === "pending"
                          ? "En attente"
                          : "Masqué"}
                      </span>
                      {rev.verifiedPurchase && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                          <CheckCircle2 className="h-3 w-3" />
                          Achat vérifié
                        </span>
                      )}
                    </div>

                    <h3 className="mt-2 text-sm font-bold text-zinc-950">{rev.title}</h3>
                    <p className="mt-0.5 text-xs text-zinc-500">
                      Produit :{" "}
                      <span className="font-semibold text-zinc-800">
                        {productTitleById.get(rev.productId) || rev.productId}
                      </span>{" "}
                      · Par {rev.authorName} ({rev.authorEmail}) ·{" "}
                      {formatDate(rev.createdAt, "fr")}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {rev.status !== "published" && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          moderateReview(rev.id, "published", replyDrafts[rev.id])
                        }
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Publier
                      </button>
                    )}
                    {rev.status !== "hidden" && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          moderateReview(rev.id, "hidden", replyDrafts[rev.id])
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-50 disabled:opacity-50"
                      >
                        <EyeOff className="h-3.5 w-3.5" />
                        Masquer
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => deleteReview(rev.id)}
                      className="inline-flex items-center justify-center rounded-lg border border-red-200 bg-red-50 p-1.5 text-red-600 transition hover:bg-red-100 disabled:opacity-50"
                      aria-label="Supprimer l'avis"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <p className="mt-3 rounded-lg bg-zinc-50 p-3 text-xs leading-relaxed text-zinc-700">
                  {rev.comment}
                </p>

                {/* Réponse officielle */}
                <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    value={replyDrafts[rev.id] ?? ""}
                    onChange={(e) =>
                      setReplyDrafts((prev) => ({ ...prev, [rev.id]: e.target.value }))
                    }
                    placeholder="Réponse publique de la boutique (optionnelle)…"
                    className="input-field min-h-[38px] flex-1 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() =>
                      moderateReview(rev.id, rev.status, replyDrafts[rev.id] ?? "")
                    }
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-zinc-950 px-4 py-2 text-xs font-semibold text-white transition hover:bg-zinc-800 disabled:opacity-50"
                  >
                    Enregistrer la réponse
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
