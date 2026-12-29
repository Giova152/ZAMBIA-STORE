"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Check,
  Copy,
  Edit3,
  Loader2,
  Plus,
  Search,
  Share2,
  Trash2,
  X,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { useAdminUI } from "@/components/admin/AdminUIProvider";
import { ImageUploadField } from "@/components/admin/ImageUploadField";
import { Product, SocialQueueItem } from "@/types/store";

interface BlogPostRow {
  id: string;
  slug: string;
  titleFr: string;
  excerptFr: string;
  titleEn: string;
  category: "classique" | "oversize" | "entretien" | "atelier";
  published: boolean;
  readingTimeMin: number;
  coverImage?: string;
}

export function AdminContent() {
  const { refreshCatalog } = useStore();
  const { toast, confirmAction } = useAdminUI();

  const [posts, setPosts] = useState<BlogPostRow[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [socialQueue, setSocialQueue] = useState<SocialQueueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");

  // Création d'article
  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newPost, setNewPost] = useState({
    titleFr: "",
    excerptFr: "",
    contentFr: "",
    titleEn: "",
    excerptEn: "",
    contentEn: "",
    category: "classique" as BlogPostRow["category"],
    published: true,
    coverImage: "",
  });

  // Édition rapide
  const [editingPost, setEditingPost] = useState<BlogPostRow | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);

  // Publication sociale
  const [socialPlatform, setSocialPlatform] = useState<SocialQueueItem["platform"]>("instagram");
  const [socialProductSlug, setSocialProductSlug] = useState("");
  const [socialCaption, setSocialCaption] = useState("");
  const [queuingSocial, setQueuingSocial] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const fetchContent = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin", { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        const mappedPosts: BlogPostRow[] = (json.posts || []).map((p: any) => ({
          id: String(p.id || ""),
          slug: String(p.slug || ""),
          titleFr: String(p.fr?.title || p.titleFr || p.title || "Sans titre"),
          excerptFr: String(p.fr?.excerpt || p.excerptFr || ""),
          titleEn: String(p.en?.title || p.titleEn || p.fr?.title || ""),
          category: (p.category || "classique") as BlogPostRow["category"],
          published: Boolean(p.published),
          readingTimeMin: Number(p.readingTimeMin ?? 3),
          coverImage: p.coverImage ? String(p.coverImage) : undefined,
        }));
        setPosts(mappedPosts);
        const prods: Product[] = json.products || [];
        setProducts(prods);
        if (prods.length > 0 && !socialProductSlug) {
          setSocialProductSlug(prods[0].slug);
        }
        setSocialQueue(json.socialQueue || []);
      }
    } catch {
      toast.error("Impossible de charger le contenu.");
    } finally {
      setLoading(false);
    }
  }, [socialProductSlug, toast]);

  useEffect(() => {
    fetchContent();
  }, [fetchContent]);

  const filtered = posts.filter((p) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      p.titleFr.toLowerCase().includes(q) ||
      p.titleEn.toLowerCase().includes(q) ||
      p.slug.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q)
    );
  });

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create_post",
          titleFr: newPost.titleFr.trim(),
          excerptFr: newPost.excerptFr.trim(),
          contentFr: newPost.contentFr.trim(),
          titleEn: (newPost.titleEn.trim() || newPost.titleFr.trim()),
          excerptEn: (newPost.excerptEn.trim() || newPost.excerptFr.trim()),
          contentEn: (newPost.contentEn.trim() || newPost.contentFr.trim()),
          category: newPost.category,
          published: newPost.published,
          coverImage: newPost.coverImage || undefined,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        await fetchContent();
        await refreshCatalog();
        setShowCreate(false);
        setNewPost({
          titleFr: "",
          excerptFr: "",
          contentFr: "",
          titleEn: "",
          excerptEn: "",
          contentEn: "",
          category: "classique",
          published: true,
          coverImage: "",
        });
        toast.success("Nouvel article créé et enregistré.");
      } else {
        toast.error(json.error || "Vérifiez les champs (titre ≥ 4 car., contenu ≥ 20 car.).");
      }
    } catch {
      toast.error("Erreur réseau.");
    } finally {
      setCreating(false);
    }
  };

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
        await fetchContent();
        await refreshCatalog();
        toast.success(
          published
            ? `Article « ${post.titleFr} » publié.`
            : `Article « ${post.titleFr} » mis en brouillon.`
        );
      } else {
        const json = await res.json().catch(() => ({}));
        toast.error(json.error || "Échec de la mise à jour.");
      }
    } catch {
      toast.error("Erreur réseau.");
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPost) return;
    setSavingEdit(true);
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_post",
          postId: editingPost.id,
          titleFr: editingPost.titleFr,
          excerptFr: editingPost.excerptFr,
          published: editingPost.published,
          coverImage: editingPost.coverImage || "",
        }),
      });
      if (res.ok) {
        await fetchContent();
        await refreshCatalog();
        setEditingPost(null);
        toast.success("Article mis à jour.");
      } else {
        const json = await res.json().catch(() => ({}));
        toast.error(json.error || "Échec de la mise à jour.");
      }
    } catch {
      toast.error("Erreur réseau.");
    } finally {
      setSavingEdit(false);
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
        await fetchContent();
        await refreshCatalog();
        toast.success(`Article « ${post.titleFr} » supprimé.`);
      } else {
        const json = await res.json().catch(() => ({}));
        toast.error(json.error || "Impossible de supprimer l'article.");
      }
    } catch {
      toast.error("Erreur réseau.");
    }
  };

  const handleQueueSocial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!socialProductSlug || socialCaption.trim().length < 5) {
      toast.error("Sélectionnez un produit et saisissez une légende (5 caractères min.).");
      return;
    }
    setQueuingSocial(true);
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "queue_social",
          platform: socialPlatform,
          productSlug: socialProductSlug,
          caption: socialCaption.trim(),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        await fetchContent();
        setSocialCaption("");
        toast.success("Publication enregistrée dans la file sociale.");
      } else {
        toast.error(json.error || "Impossible d'enregistrer la publication.");
      }
    } catch {
      toast.error("Erreur réseau.");
    } finally {
      setQueuingSocial(false);
    }
  };

  const handleCopySocial = (item: SocialQueueItem) => {
    const siteUrl = typeof window !== "undefined" ? window.location.origin : "";
    const text = `${item.caption}\n\n${siteUrl}/produit/${item.productSlug}`;
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(item.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  if (loading) {
    return (
      <div className="font-admin flex items-center justify-center py-20 text-sm text-zinc-500">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        Chargement du contenu…
      </div>
    );
  }

  return (
    <div className="font-admin space-y-6">
      {/* En-tête + Recherche + Bouton créer */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="font-display text-xl font-bold text-zinc-950">
            Blog & Publication sociale ({posts.length})
          </h2>
          <p className="text-sm text-zinc-500">
            Gérez les articles du Journal ZAMBIA et préparez vos publications sociales.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher un article…"
              className="input-field min-h-0 h-10 pl-9 text-xs"
            />
          </div>
          <button
            type="button"
            onClick={() => setShowCreate((v) => !v)}
            className="btn-primary min-h-0 h-10 px-4 text-xs uppercase tracking-wider"
          >
            {showCreate ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
            {showCreate ? "Fermer" : "Nouvel article"}
          </button>
        </div>
      </div>

      {/* Formulaire de création d'article */}
      {showCreate && (
        <form
          onSubmit={handleCreatePost}
          className="rounded-xl border border-zinc-200 bg-white p-5 sm:p-6 space-y-4"
        >
          <h3 className="text-sm font-bold text-zinc-950">Créer un article du Journal</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-zinc-800">Titre (FR) *</label>
              <input
                required
                minLength={4}
                value={newPost.titleFr}
                onChange={(e) => setNewPost({ ...newPost, titleFr: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-zinc-800">Catégorie *</label>
              <select
                value={newPost.category}
                onChange={(e) =>
                  setNewPost({ ...newPost, category: e.target.value as BlogPostRow["category"] })
                }
                className="input-field"
              >
                <option value="classique">Classique</option>
                <option value="oversize">Oversize</option>
                <option value="entretien">Entretien</option>
                <option value="atelier">Atelier</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-bold text-zinc-800">Résumé (FR) *</label>
              <input
                required
                minLength={10}
                value={newPost.excerptFr}
                onChange={(e) => setNewPost({ ...newPost, excerptFr: e.target.value })}
                className="input-field"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-bold text-zinc-800">
                Contenu complet (FR) *
              </label>
              <textarea
                required
                minLength={20}
                rows={4}
                value={newPost.contentFr}
                onChange={(e) => setNewPost({ ...newPost, contentFr: e.target.value })}
                className="input-field min-h-[110px]"
              />
            </div>
            <div className="sm:col-span-2 max-w-sm">
              <ImageUploadField
                label="Photo de couverture de l'article"
                value={newPost.coverImage}
                onChange={(url) => setNewPost({ ...newPost, coverImage: url })}
                aspectClassName="aspect-[16/10] max-h-56"
                onError={(msg) => toast.error(msg)}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-zinc-800">
              <input
                type="checkbox"
                checked={newPost.published}
                onChange={(e) => setNewPost({ ...newPost, published: e.target.checked })}
                className="h-4 w-4 accent-zinc-950"
              />
              Publier immédiatement sur la boutique
            </label>
            <button
              type="submit"
              disabled={creating}
              className="btn-primary py-2.5 text-xs uppercase tracking-wider"
            >
              {creating && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Enregistrer l&apos;article
            </button>
          </div>
        </form>
      )}

      {/* Liste des articles */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.length === 0 ? (
          <div className="rounded-xl border border-zinc-200 bg-white p-8 text-center sm:col-span-2 lg:col-span-3">
            <p className="text-sm text-zinc-500">Aucun article trouvé.</p>
          </div>
        ) : (
          filtered.map((p) => (
            <div
              key={p.id}
              className="flex flex-col rounded-xl border border-zinc-200/90 bg-white p-5"
            >
              {p.coverImage && (
                <div className="relative mb-3 aspect-[16/10] overflow-hidden rounded-lg bg-zinc-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={p.coverImage}
                    alt={p.titleFr}
                    className="h-full w-full object-cover"
                  />
                </div>
              )}
              <div className="mb-3 flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                    {p.category}
                  </p>
                  <h3 className="mt-1 font-bold leading-snug text-zinc-950">{p.titleFr}</h3>
                  {p.excerptFr && (
                    <p className="mt-1.5 line-clamp-2 text-xs text-zinc-500">{p.excerptFr}</p>
                  )}
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                    p.published
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-zinc-100 text-zinc-600"
                  }`}
                >
                  {p.published ? "Publié" : "Brouillon"}
                </span>
              </div>

              <div className="mt-auto flex items-center justify-between gap-2 border-t border-zinc-100 pt-3">
                <p className="text-[11px] text-zinc-400">{p.readingTimeMin} min</p>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handlePublish(p, !p.published)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                      p.published
                        ? "bg-zinc-950 text-white hover:bg-zinc-800"
                        : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
                    }`}
                  >
                    {p.published ? "Dépublier" : "Publier"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingPost(p)}
                    className="inline-flex items-center rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-[11px] font-bold text-zinc-700 hover:bg-zinc-50"
                  >
                    <Edit3 className="mr-1 h-3 w-3" />
                    Éditer
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeletePost(p)}
                    className="inline-flex items-center rounded-lg bg-red-50 px-2 py-1 text-[11px] font-bold text-red-600 hover:bg-red-100"
                    aria-label="Supprimer l'article"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Modale d'édition rapide */}
      {editingPost && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 p-3 backdrop-blur-xs sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditingPost(null);
          }}
        >
          <form
            onSubmit={handleSaveEdit}
            className="max-h-[90vh] w-full max-w-md space-y-4 overflow-y-auto rounded-2xl border border-zinc-200 bg-white p-4 shadow-2xl sm:p-6"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-zinc-950">Modifier l&apos;article</h3>
              <button
                type="button"
                onClick={() => setEditingPost(null)}
                className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-zinc-800">Titre (FR)</label>
              <input
                required
                value={editingPost.titleFr}
                onChange={(e) => setEditingPost({ ...editingPost, titleFr: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-zinc-800">Résumé (FR)</label>
              <textarea
                rows={3}
                value={editingPost.excerptFr}
                onChange={(e) => setEditingPost({ ...editingPost, excerptFr: e.target.value })}
                className="input-field min-h-[84px]"
              />
            </div>
            <ImageUploadField
              label="Photo de couverture de l'article"
              value={editingPost.coverImage || ""}
              onChange={(url) => setEditingPost({ ...editingPost, coverImage: url })}
              aspectClassName="aspect-[16/10] max-h-52"
              onError={(msg) => toast.error(msg)}
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingPost(null)}
                className="rounded-xl border border-zinc-200 px-4 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={savingEdit}
                className="btn-primary py-2 text-xs uppercase tracking-wider"
              >
                {savingEdit && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Enregistrer
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Publication sociale */}
      <div className="rounded-xl border border-zinc-200/90 bg-white p-5 sm:p-6 space-y-5">
        <div>
          <h3 className="font-display text-lg font-bold text-zinc-950">
            Publication sociale & Groupes de vente
          </h3>
          <p className="text-xs text-zinc-500">
            Préparez vos annonces produits pour Instagram, groupes Facebook, TikTok ou X et copiez-les en un clic.
          </p>
        </div>

        <form onSubmit={handleQueueSocial} className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold text-zinc-800">Réseau</label>
            <select
              value={socialPlatform}
              onChange={(e) =>
                setSocialPlatform(e.target.value as SocialQueueItem["platform"])
              }
              className="input-field"
            >
              <option value="instagram">Instagram</option>
              <option value="facebook_group">Groupe Facebook</option>
              <option value="tiktok">TikTok</option>
              <option value="x">X (Twitter)</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-zinc-800">Produit à promouvoir</label>
            <select
              value={socialProductSlug}
              onChange={(e) => setSocialProductSlug(e.target.value)}
              className="input-field"
            >
              {products.map((prod) => (
                <option key={prod.id} value={prod.slug}>
                  {prod.title}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-bold text-zinc-800">
              Texte de la publication *
            </label>
            <textarea
              required
              minLength={5}
              rows={2}
              value={socialCaption}
              onChange={(e) => setSocialCaption(e.target.value)}
              className="input-field min-h-[72px]"
            />
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={queuingSocial}
              className="btn-primary py-2.5 text-xs uppercase tracking-wider"
            >
              {queuingSocial ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Share2 className="h-3.5 w-3.5" />
              )}
              Ajouter à la file sociale
            </button>
          </div>
        </form>

        {socialQueue.length > 0 && (
          <div className="divide-y divide-zinc-100 rounded-xl border border-zinc-200">
            {socialQueue.slice(0, 6).map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 p-3.5 text-xs"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-bold uppercase text-zinc-900">
                    {item.platform.replace("_", " ")} ·{" "}
                    <span className="font-mono font-normal lowercase text-zinc-500">
                      /produit/{item.productSlug}
                    </span>
                  </p>
                  <p className="mt-1 text-zinc-600">{item.caption}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopySocial(item)}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 font-semibold text-zinc-700 hover:bg-zinc-50"
                >
                  {copiedId === item.id ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      Copié
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copier
                    </>
                  )}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
