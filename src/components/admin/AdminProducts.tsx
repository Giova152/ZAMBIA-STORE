"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Plus,
  Trash2,
  Edit3,
  Save,
  X,
  Search,
  Filter,
  Package,
  Truck,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { formatPrice, getStyleLabel, centsToFcfa, fcfaToCents } from "@/lib/format";
import { getProductMedia } from "@/lib/product-images";
import { useAdminUI } from "@/components/admin/AdminUIProvider";
import { ImageUploadField } from "@/components/admin/ImageUploadField";
import { ProductCategory } from "@/types/store";

const STYLES: Array<{ id: string; label: string }> = [
  { id: "col_rond", label: "Col rond" },
  { id: "col_v", label: "Col V" },
  { id: "oversize", label: "Oversize" },
  { id: "polo", label: "Polo" },
];

const CATEGORIES: Array<{ id: string; label: string }> = [
  { id: "classique", label: "Classique" },
  { id: "oversize", label: "Oversize" },
  { id: "polo", label: "Polo" },
  { id: "capsule", label: "Capsule" },
];

const STATUSES: Array<{ id: string; label: string }> = [
  { id: "published", label: "Publié" },
  { id: "draft", label: "Brouillon" },
  { id: "archived", label: "Archivé" },
];

interface ProductRow {
  id: string;
  title: string;
  titleEn: string;
  subtitle: string;
  description: string;
  category: ProductCategory;
  basePriceCents: number;
  grammageGsm: number;
  status: string;
  featured: boolean;
  frontImage?: string;
  backImage?: string;
  variants: Array<{
    id: string;
    sku: string;
    size: string;
    style: string;
    material: string;
    colorId: string;
    colorName: string;
    colorHex: string;
    priceCents: number;
    stock: number;
    status: string;
  }>;
}

export function AdminProducts() {
  const { locale, refreshCatalog } = useStore();
  const { toast, confirmAction } = useAdminUI();
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editImages, setEditImages] = useState<{ frontImage: string; backImage: string }>({
    frontImage: "",
    backImage: "",
  });
  const [expandedVariantsId, setExpandedVariantsId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");

  // Création
  const [newProd, setNewProd] = useState({
    title: "",
    titleEn: "",
    subtitle: "",
    description: "Nouvelle pièce créée depuis le back-office ZAMBIA STORE.",
    category: "classique" as const,
    price: "25000",
    gsm: "220",
    initialStock: "12",
    frontImage: "",
    backImage: "",
  });
  const [creating, setCreating] = useState(false);

  // Filtrer
  const filtered = useMemo(() => {
    return products.filter((p) => {
      const q = query.toLowerCase();
      const matchQuery =
        String(p.title || "").toLowerCase().includes(q) ||
        String(p.titleEn || "").toLowerCase().includes(q) ||
        String(p.subtitle || "").toLowerCase().includes(q);
      const matchCat =
        categoryFilter === "all" || p.category === categoryFilter;
      return matchQuery && matchCat;
    });
  }, [products, query, categoryFilter]);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin", { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        const mapped: ProductRow[] = (json.products || []).map((p: any) => ({
          id: p.id,
          title: p.title,
          titleEn: p.titleEn || p.title,
          subtitle: p.subtitle,
          description: p.description,
          category: (p.category || "classique") as ProductCategory,
          basePriceCents: p.basePriceCents,
          grammageGsm: p.grammageGsm,
          status: p.status,
          featured: Boolean(p.featured),
          frontImage: p.frontImage || undefined,
          backImage: p.backImage || undefined,
          variants: (p.variants || []).map((v: any) => ({
            id: v.id,
            sku: v.sku,
            size: v.size,
            style: v.style,
            material: v.material,
            colorId: v.colorId,
            colorName: v.colorName,
            colorHex: v.colorHex,
            priceCents: v.priceCents,
            stock: v.stock,
            status: v.status,
          })),
        }));
        setProducts(mapped);
      }
    } catch {
      // Ignorer
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const handleAction = async (payload: Record<string, unknown>, successMsg: string) => {
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        await fetchProducts();
        await refreshCatalog();
        toast.success(successMsg);
        return true;
      }
      const json = await res.json().catch(() => ({}));
      toast.error(json.error || "Action refusée.");
      return false;
    } catch {
      toast.error("Erreur réseau.");
      return false;
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    const ok = await handleAction(
      {
        action: "create_product",
        title: newProd.title,
        titleEn: newProd.titleEn || newProd.title,
        subtitle: newProd.subtitle,
        description: newProd.description,
        category: newProd.category,
        basePriceCents: fcfaToCents(Number(newProd.price || 0)),
        grammageGsm: Number(newProd.gsm || 220),
        initialStock: Math.max(0, Math.floor(Number(newProd.initialStock || 0))),
        designMotif: "minimal",
        frontImage: newProd.frontImage || undefined,
        backImage: newProd.backImage || undefined,
      },
      "Produit créé."
    );
    if (ok) {
      setNewProd({
        title: "",
        titleEn: "",
        subtitle: "",
        description: "Nouvelle pièce créée depuis le back-office ZAMBIA STORE.",
        category: "classique",
        price: "25000",
        gsm: "220",
        initialStock: "12",
        frontImage: "",
        backImage: "",
      });
      setCreating(false);
    } else {
      setCreating(false);
    }
  };

  const handleUpdate = async (e: React.FormEvent, product: ProductRow) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget as HTMLFormElement);
    const ok = await handleAction(
      {
        action: "update_product",
        productId: product.id,
        title: String(fd.get("title") || product.title),
        titleEn: String(fd.get("titleEn") || product.titleEn),
        subtitle: String(fd.get("subtitle") || product.subtitle),
        description: String(fd.get("description") || product.description),
        category: String(fd.get("category") || product.category),
        basePriceCents: fcfaToCents(
          Number(fd.get("priceFcfa") || centsToFcfa(product.basePriceCents))
        ),
        grammageGsm: Number(fd.get("gsm") || product.grammageGsm),
        status: String(fd.get("status") || product.status),
        featured: fd.get("featured") === "on",
        syncVariantsPrice: fd.get("syncVariantsPrice") === "on",
        frontImage: editImages.frontImage || "",
        backImage: editImages.backImage || "",
      },
      `Produit "${product.title}" mis à jour.`
    );
    if (ok) setEditingId(null);
  };

  const startEditing = (product: ProductRow) => {
    setEditImages({
      frontImage: product.frontImage || "",
      backImage: product.backImage || "",
    });
    setEditingId(product.id);
  };

  const handleDelete = async (product: ProductRow) => {
    const ok = await confirmAction({
      title: `Supprimer « ${product.title} »`,
      description: "Le produit et toutes ses variantes seront définitivement supprimés.",
      confirmLabel: "Supprimer",
      danger: true,
    });
    if (ok) {
      await handleAction(
        { action: "delete_product", productId: product.id },
        `Produit « ${product.title} » supprimé.`
      );
    }
  };

  const handleVariantUpdate = async (variant: any, fd: FormData) => {
    await handleAction(
      {
        action: "update_variant_stock",
        variantId: variant.id,
        stock: Number(fd.get("stock") || 0),
        priceCents: fcfaToCents(
          Number(fd.get("priceFcfa") || centsToFcfa(variant.priceCents))
        ),
      },
      `Variante ${variant.sku} mise à jour.`
    );
  };

  if (loading) {
    return (
      <div className="font-admin flex flex-col items-center justify-center py-20 text-center">
        <p className="text-sm text-zinc-600">Chargement du catalogue…</p>
      </div>
    );
  }

  return (
    <div className="font-admin space-y-6">
      {/* Header + Create form */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-zinc-950">
            Gestion du catalogue ({filtered.length} produits)
          </h2>
          <p className="text-sm text-zinc-500">
            Créer, modifier et supprimer les produits et leurs variantes.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher un produit…"
              className="input-field pl-9"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="input-field"
          >
            <option value="all">Toutes catégories</option>
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Create Product Form */}
      <div className="card-surface p-5 sm:p-6">
        <div className="flex items-center gap-2 mb-4">
          <Plus className="h-4 w-4 text-copper-600" />
          <h3 className="font-display font-bold text-lg text-zinc-950">
            Ajouter un produit
          </h3>
        </div>
        <form onSubmit={handleCreate} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-2">
            <label className="text-[11px] font-bold text-zinc-700 block mb-1">
              Nom FR
            </label>
            <input
              required
              value={newProd.title}
              onChange={(e) => setNewProd({ ...newProd, title: e.target.value })}
              placeholder="Tee-shirt Savane"
              className="input-field"
            />
          </div>
          <div className="lg:col-span-2">
            <label className="text-[11px] font-bold text-zinc-700 block mb-1">
              Nom EN
            </label>
            <input
              value={newProd.titleEn}
              onChange={(e) => setNewProd({ ...newProd, titleEn: e.target.value })}
              placeholder="Savanna Tee"
              className="input-field"
            />
          </div>
          <div>
            <label className="text-[11px] font-bold text-zinc-700 block mb-1">
              Catégorie
            </label>
            <select
              value={newProd.category}
              onChange={(e) =>
                setNewProd({ ...newProd, category: e.target.value as any })
              }
              className="input-field"
            >
              {CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-[11px] font-bold text-zinc-700 block mb-1">
              Prix de base (FCFA)
            </label>
            <input
              required
              type="number"
              step="50"
              min="100"
              value={newProd.price}
              onChange={(e) => setNewProd({ ...newProd, price: e.target.value })}
              placeholder="25000"
              className="input-field"
            />
          </div>
          <div>
            <label className="text-[11px] font-bold text-zinc-700 block mb-1">
              Grammage (g/m²)
            </label>
            <input
              required
              type="number"
              min="120"
              max="450"
              value={newProd.gsm}
              onChange={(e) => setNewProd({ ...newProd, gsm: e.target.value })}
              placeholder="220"
              className="input-field"
            />
          </div>
          <div>
            <label className="text-[11px] font-bold text-zinc-700 block mb-1">
              Quantité initiale par variante
            </label>
            <input
              required
              type="number"
              min="0"
              max="999"
              value={newProd.initialStock}
              onChange={(e) =>
                setNewProd({ ...newProd, initialStock: e.target.value })
              }
              placeholder="12"
              className="input-field"
            />
            <p className="mt-1 text-[10px] leading-snug text-zinc-500">
              Stock appliqué à chaque taille (S, M, L, XL) et coloris publié.
            </p>
          </div>
          <div className="lg:col-span-2">
            <label className="text-[11px] font-bold text-zinc-700 block mb-1">
              Sous-titre
            </label>
            <input
              required
              value={newProd.subtitle}
              onChange={(e) => setNewProd({ ...newProd, subtitle: e.target.value })}
              placeholder="Coupe atelier • Coton bio"
              className="input-field"
            />
          </div>
          <div className="lg:col-span-2">
            <label className="text-[11px] font-bold text-zinc-700 block mb-1">
              Description
            </label>
            <textarea
              required
              rows={2}
              value={newProd.description}
              onChange={(e) =>
                setNewProd({ ...newProd, description: e.target.value })
              }
              className="input-field"
            />
          </div>
          <div className="sm:col-span-2 grid gap-4 sm:grid-cols-2">
            <ImageUploadField
              label="Photo Face (produit)"
              value={newProd.frontImage}
              onChange={(url) => setNewProd({ ...newProd, frontImage: url })}
              aspectClassName="aspect-[4/5] max-h-64"
              onError={(msg) => toast.error(msg)}
            />
            <ImageUploadField
              label="Photo Dos (produit)"
              value={newProd.backImage}
              onChange={(url) => setNewProd({ ...newProd, backImage: url })}
              aspectClassName="aspect-[4/5] max-h-64"
              onError={(msg) => toast.error(msg)}
            />
          </div>
          <div className="lg:col-span-4 flex items-end">
            <button
              type="submit"
              disabled={creating}
              className="btn-primary py-2.5 text-xs uppercase tracking-wider"
            >
              {creating ? "Création…" : "Créer le produit"}
            </button>
          </div>
        </form>
      </div>

      {/* Product List */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="card-surface p-8 text-center">
            <p className="text-sm text-zinc-500">
              {locale === "fr"
                ? "Aucun produit trouvé."
                : "No products found."}
            </p>
          </div>
        ) : (
          filtered.map((p) => {
            const isEditing = editingId === p.id;
            const showVariants = expandedVariantsId === p.id;
            return (
              <div key={p.id} className="card-surface p-4 sm:p-5">
                <div className="mb-3 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={getProductMedia(p).front}
                      alt={p.title}
                      className="h-14 w-12 shrink-0 rounded-lg border border-zinc-200 object-cover"
                    />
                    <div>
                      <h3 className="font-display font-bold text-base text-zinc-950">
                        {p.title}
                      </h3>
                      <p className="text-xs text-zinc-600">
                        {p.category.toUpperCase()} • {p.grammageGsm} g/m² • {p.variants.length} variante(s) •{" "}
                        <span
                          className={
                            p.variants.reduce((sum, v) => sum + v.stock, 0) > 0
                              ? "font-semibold text-emeraldBrand-700"
                              : "font-semibold text-red-600"
                          }
                        >
                          {p.variants.reduce((sum, v) => sum + v.stock, 0)} unité(s) en stock
                        </span>
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        p.status === "published"
                          ? "bg-emeraldBrand-100 text-emeraldBrand-800"
                          : p.status === "draft"
                          ? "bg-zinc-100 text-zinc-700"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {p.status}
                    </span>
                    {p.featured && (
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-copper-100 text-copper-700">
                        Mis en avant
                      </span>
                    )}
                  </div>
                </div>

                {isEditing ? (
                  <form
                    onSubmit={(e) => handleUpdate(e, p)}
                    className="mt-3 space-y-3 rounded-xl border border-zinc-200 bg-zinc-50 p-4"
                  >
                    <div className="grid gap-3 sm:grid-cols-2 max-w-xl">
                      <ImageUploadField
                        label="Photo Face"
                        value={editImages.frontImage}
                        onChange={(url) =>
                          setEditImages((prev) => ({ ...prev, frontImage: url }))
                        }
                        aspectClassName="aspect-[4/5] max-h-56"
                        onError={(msg) => toast.error(msg)}
                      />
                      <ImageUploadField
                        label="Photo Dos"
                        value={editImages.backImage}
                        onChange={(url) =>
                          setEditImages((prev) => ({ ...prev, backImage: url }))
                        }
                        aspectClassName="aspect-[4/5] max-h-56"
                        onError={(msg) => toast.error(msg)}
                      />
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      <div>
                        <label className="text-[11px] font-bold text-zinc-700 block mb-1">
                          Nom FR
                        </label>
                        <input
                          name="title"
                          defaultValue={p.title}
                          className="input-field text-xs"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-zinc-700 block mb-1">
                          Prix (FCFA)
                        </label>
                        <input
                          name="priceFcfa"
                          type="number"
                          step="5"
                          min="100"
                          defaultValue={centsToFcfa(p.basePriceCents)}
                          className="input-field text-xs"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-zinc-700 block mb-1">
                          Grammage
                        </label>
                        <input
                          name="gsm"
                          type="number"
                          defaultValue={p.grammageGsm}
                          className="input-field text-xs"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-zinc-700 block mb-1">
                          Statut
                        </label>
                        <select
                          name="status"
                          defaultValue={p.status}
                          className="input-field text-xs"
                        >
                          {STATUSES.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 pt-2">
                      <label className="flex items-center gap-1.5 text-xs font-semibold text-zinc-800">
                        <input
                          type="checkbox"
                          name="featured"
                          defaultChecked={p.featured}
                          className="accent-zinc-950"
                        />
                        Mettre en avant
                      </label>
                      <label className="flex items-center gap-1.5 text-xs font-semibold text-zinc-800">
                        <input
                          type="checkbox"
                          name="syncVariantsPrice"
                          defaultChecked
                          className="accent-zinc-950"
                        />
                        Répercuter sur variantes
                      </label>
                      <button
                        type="submit"
                        className="btn-primary py-2 text-xs"
                      >
                        <Save className="h-3.5 w-3.5 mr-1.5" />
                        Enregistrer
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="text-xs text-zinc-500 hover:text-zinc-900"
                      >
                        Annuler
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-2 mt-3">
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => startEditing(p)}
                        className="btn-secondary min-h-0 px-3 py-1.5 text-xs"
                      >
                        <Edit3 className="h-3.5 w-3.5 mr-1" />
                        Modifier
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedVariantsId(
                            showVariants ? null : p.id
                          )
                        }
                        className="btn-secondary min-h-0 px-3 py-1.5 text-xs"
                      >
                        {showVariants ? "Masquer" : "Prix & Stocks"}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(p)}
                        className="rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700 hover:bg-red-100"
                      >
                        <Trash2 className="h-3.5 w-3.5 mr-1" />
                        Supprimer
                      </button>
                    </div>
                  </div>
                )}

                {/* Variants */}
                {showVariants && !isEditing && (
                  <div className="mt-4 max-h-64 overflow-y-auto rounded-xl border border-zinc-200 bg-zinc-50 p-3">
                    <p className="mb-2 text-[11px] font-bold uppercase text-zinc-500">
                      Variantes (modifiez prix et stock en direct)
                    </p>
                    <div className="space-y-1.5">
                      {p.variants.map((v) => (
                        <form
                          key={v.id}
                          onSubmit={(e) => {
                            e.preventDefault();
                            const fd = new FormData(e.currentTarget);
                            handleVariantUpdate(v, fd);
                          }}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white px-3 py-2 text-xs shadow-xs"
                        >
                          <div className="min-w-0 flex-1">
                            <span className="font-bold text-zinc-950 truncate">
                              {v.sku}
                            </span>
                            <span className="ml-2 text-[10px] text-zinc-500">
                              {v.size} • {v.style} • {v.material}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <label className="flex items-center gap-1 text-[10px]">
                              FCFA
                              <input
                                name="priceFcfa"
                                type="number"
                                step="5"
                                min="100"
                                defaultValue={centsToFcfa(v.priceCents)}
                                className="w-20 rounded border border-zinc-300 px-1.5 py-1 text-[10px] font-bold"
                              />
                            </label>
                            <label className="flex items-center gap-1 text-[10px]">
                              Stock
                              <input
                                name="stock"
                                type="number"
                                min="0"
                                defaultValue={v.stock}
                                className="w-14 rounded border border-zinc-300 px-1.5 py-1 text-[10px] font-bold"
                              />
                            </label>
                            <button
                              type="submit"
                              className="rounded-lg bg-zinc-950 px-2.5 py-1 text-[10px] font-bold text-white hover:bg-copper-600"
                            >
                              OK
                            </button>
                          </div>
                        </form>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
