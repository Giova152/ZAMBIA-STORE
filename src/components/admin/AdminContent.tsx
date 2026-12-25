"use client";

import React, { useCallback, useEffect, useState } from "react";
import { BookOpen, Share2, Search, Edit3, Trash2 } from "lucide-react";

interface BlogPostRow {
  id: string;
  slug: string;
  titleFr: string;
  titleEn: string;
  category: string;
  published: boolean;
  readingTimeMin: number;
}

import { useAdminUI } from "@/components/admin/AdminUIProvider";

export function AdminContent() {
  const { toast, confirmAction } = useAdminUI();
  const [posts, setPosts] = useState<BlogPostRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");

  const fetchPosts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin", { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        setPosts(
          (json.posts || []).map((p: any) => ({
            id: p.id,
            slug: p.slug,
            titleFr: p.titleFr || p.title,
            titleEn: p.titleEn || p.title,
            category: p.category,
            published: Boolean(p.published),
            readingTimeMin: p.readingTimeMin ?? 5,
          }))
        );
      }
    } catch {
      // Ignorer
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  const filtered = posts.filter((p) => {
    const q = query.toLowerCase();
    return (
      p.titleFr.toLowerCase().includes(q) ||
      p.titleEn.toLowerCase().includes(q) ||
      p.slug.toLowerCase().includes(q)
    );
  });

  const handlePublish = async (post: BlogPostRow, published: boolean) => {
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_post",
          postId: post.id,
          published,
        }),
      });
      if (res.ok) {
        await fetchPosts();
        toast.success(published ? `Article « ${post.titleFr} » publié.` : `Article « ${post.titleFr} » mis en brouillon.`);
      } else {
        const json = await res.json().catch(() => ({}));
        toast.error(json.error || "Échec de la mise à jour.");
      }
    } catch {
      toast.error("Erreur réseau.");
    }
  };

  const handleDeletePost = async (post: BlogPostRow) => {
    const ok = await confirmAction({
      title: `Supprimer l'article « ${post.titleFr} »`,
      description: "L'article sera retiré définitivement du Journal ZAMBIA.",
      confirmLabel: "Supprimer",
      danger: true,
    });
    if (!ok) return;
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "delete_post", postId: post.id }),
      });
      if (res.ok) {
        await fetchPosts();
        toast.success(`Article « ${post.titleFr} » supprimé.`);
      } else {
        const json = await res.json().catch(() => ({}));
        toast.error(json.error || "Impossible de supprimer l'article.");
      }
    } catch {
      toast.error("Erreur réseau.");
    }
  };

  if (loading) {
    return (
      <div className="font-admin flex flex-col items-center justify-center py-20 text-center">
        <p className="text-sm text-zinc-600">Chargement du contenu…</p>
      </div>
    );
  }

  return (
    <div className="font-admin space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-zinc-950">
            Blog & Publication sociale
          </h2>
          <p className="text-sm text-zinc-500">
            Publiez des articles bilingues et gérez vos réseaux sociaux.
          </p>
        </div>
        <div className="relative flex-1 lg:w-64">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Titre, slug, catégorie…"
            className="input-field pl-9"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.length === 0 ? (
          <div className="lg:col-span-3 card-surface p-8 text-center">
            <p className="text-sm text-zinc-500">Aucun article pour le moment.</p>
          </div>
        ) : (
          filtered.map((p) => (
            <div key={p.id} className="card-surface p-4 sm:p-5 flex flex-col">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <p className="text-[10px] font-bold uppercase text-zinc-500">
                    {p.category}
                  </p>
                  <h3 className="font-bold text-zinc-950 leading-snug">
                    {p.titleFr}
                  </h3>
                  {p.titleEn && p.titleEn !== p.titleFr && (
                    <p className="text-[11px] text-zinc-500 mt-1">
                      {p.titleEn}
                    </p>
                  )}
                </div>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                    p.published
                      ? "bg-emeraldBrand-100 text-emeraldBrand-800"
                      : "bg-zinc-100 text-zinc-600"
                  }`}
                >
                  {p.published ? "Publié" : "Brouillon"}
                </span>
              </div>
              <div className="mt-auto flex items-center justify-between gap-2 pt-3 border-t border-zinc-100">
                <p className="text-[10px] text-zinc-500">
                  {p.readingTimeMin} min de lecture
                </p>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => handlePublish(p, !p.published)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                      p.published
                        ? "bg-emeraldBrand-700 text-white hover:bg-emeraldBrand-800"
                        : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
                    }`}
                  >
                    {p.published ? "Dépublier" : "Publier"}
                  </button>
                  <button
                    type="button"
                    className="rounded-lg px-2.5 py-1 text-[11px] font-bold text-zinc-600 bg-white border border-zinc-200 hover:bg-zinc-50"
                  >
                    <Edit3 className="h-3 w-3 mr-1" />
                    Éditer
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeletePost(p)}
                    className="inline-flex items-center rounded-lg bg-red-50 px-2.5 py-1 text-[11px] font-bold text-red-600 hover:bg-red-100"
                  >
                    <Trash2 className="mr-1 h-3 w-3" />
                    Suppr.
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="card-surface p-5 sm:p-6 mt-4">
        <h3 className="font-display font-bold text-lg text-zinc-950 mb-4">
          Publication sociale
        </h3>
        <p className="text-sm text-zinc-500 mb-4">
          Programmez la publication de vos produits sur les réseaux sociaux.
        </p>
        <div className="grid gap-3 sm:grid-cols-3">
          {["instagram", "facebook", "tiktok"].map((platform) => (
            <button
              key={platform}
              type="button"
              className="flex flex-col items-center gap-2 rounded-xl border border-zinc-200 bg-white p-4 text-center hover:border-zinc-300 transition"
            >
              <Share2 className="h-5 w-5 text-zinc-500" />
              <span className="text-xs font-semibold text-zinc-700 capitalize">
                {platform}
              </span>
              <span className="text-[10px] text-zinc-400">
                Partage manuel
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
