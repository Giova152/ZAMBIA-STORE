"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  BookOpen,
  ClipboardList,
  Copy,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Package,
  Palette,
  Plus,
  Settings,
  Share2,
  ShieldCheck,
  ShoppingCart,
  Trash2,
  Users,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import {
  formatDate,
  formatPrice,
  getOrderStatusLabel,
  getTicketStatusLabel,
} from "@/lib/format";
import {
  AuditLog,
  BlogPost,
  ColorStatus,
  Order,
  OrderStatus,
  Product,
  ProductVariant,
  PromoCode,
  SocialQueueItem,
  StoreColor,
  StoreSettings,
  StoreUser,
  SupportTicket,
  TicketStatus,
} from "@/types/store";

interface AdminPayload {
  settings: StoreSettings;
  stats: {
    totalOrders: number;
    demoRevenueCents: number;
    openTickets: number;
    lowStockCount: number;
    totalProducts: number;
    publishedColors: number;
  };
  colors: StoreColor[];
  products: Product[];
  variants: ProductVariant[];
  orders: Order[];
  tickets: SupportTicket[];
  posts: BlogPost[];
  users: StoreUser[];
  auditLogs: AuditLog[];
  socialQueue: SocialQueueItem[];
  lowStockVariants: ProductVariant[];
}

type AdminTab =
  | "dashboard"
  | "products"
  | "colors"
  | "orders"
  | "tickets"
  | "content"
  | "settings"
  | "audit";

export default function AdminPage() {
  const { locale, refreshCatalog } = useStore();
  const [adminUser, setAdminUser] = useState<{
    id: string;
    email: string;
    fullName: string;
    role: "admin" | "content_manager";
  } | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [tab, setTab] = useState<AdminTab>("dashboard");
  const [data, setData] = useState<AdminPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  // Forms state
  const [newProdTitle, setNewProdTitle] = useState("");
  const [newProdTitleEn, setNewProdTitleEn] = useState("");
  const [newProdSubtitle, setNewProdSubtitle] = useState("Coupe atelier • Coton bio 220 g/m²");
  const [newProdDesc, setNewProdDesc] = useState("Nouvelle pièce créée depuis le back-office ZAMBIA STORE.");
  const [newProdCat, setNewProdCat] = useState<Product["category"]>("classique");
  const [newProdPrice, setNewProdPrice] = useState("39");
  const [newProdGsm, setNewProdGsm] = useState("220");
  const [newProdFrontImg, setNewProdFrontImg] = useState("");
  const [newProdBackImg, setNewProdBackImg] = useState("");
  const [uploadingImg, setUploadingImg] = useState(false);
  const [editingProdId, setEditingProdId] = useState<string | null>(null);
  const [expandedVariantsProdId, setExpandedVariantsProdId] = useState<string | null>(null);

  const uploadProductImage = async (file: File): Promise<string | null> => {
    setUploadingImg(true);
    setError("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Erreur d'upload image.");
        return null;
      }
      return json.url as string;
    } catch {
      setError("Erreur réseau lors de l'upload.");
      return null;
    } finally {
      setUploadingImg(false);
    }
  };

  const [colorName, setColorName] = useState("");
  const [colorNameEn, setColorNameEn] = useState("");
  const [colorHex, setColorHex] = useState("#8C4A27");
  const [colorRef, setColorRef] = useState("ZMB-COL-008");
  const [colorStatus, setColorStatus] = useState<ColorStatus>("published");

  const [replyText, setReplyText] = useState<Record<string, string>>({});
  const [orderNotes, setOrderNotes] = useState<Record<string, string>>({});

  const [postTitleFr, setPostTitleFr] = useState("");
  const [postExcerptFr, setPostExcerptFr] = useState("");
  const [postContentFr, setPostContentFr] = useState("");
  const [postTitleEn, setPostTitleEn] = useState("");
  const [postExcerptEn, setPostExcerptEn] = useState("");
  const [postContentEn, setPostContentEn] = useState("");
  const [postCategory, setPostCategory] = useState<BlogPost["category"]>("classique");

  const [socialPlatform, setSocialPlatform] = useState<SocialQueueItem["platform"]>("instagram");
  const [socialProductSlug, setSocialProductSlug] = useState("tee-shirt-oversize-kafue-heavy");
  const [socialCaption, setSocialCaption] = useState("");

  // Dynamic store settings editor state
  const [promoDrafts, setPromoDrafts] = useState<PromoCode[]>([]);
  const [newPromoCode, setNewPromoCode] = useState("");
  const [newPromoPct, setNewPromoPct] = useState("10");

  useEffect(() => {
    if (data?.settings?.promoCodes) {
      setPromoDrafts(data.settings.promoCodes);
    }
  }, [data?.settings?.promoCodes]);

  const isAuthorized = Boolean(adminUser);
  const isAdmin = adminUser?.role === "admin";

  // Verify signed HttpOnly admin session on mount
  useEffect(() => {
    fetch("/api/auth/admin", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (json?.authenticated && json.user) {
          setAdminUser(json.user);
        }
      })
      .catch(() => {})
      .finally(() => setCheckingSession(false));
  }, []);

  const fetchAdmin = useCallback(async () => {
    if (!adminUser) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) {
        if (res.status === 401 || res.status === 403) {
          setAdminUser(null);
        }
        setError(json.error || "Erreur d'accès back-office.");
      } else {
        setData(json);
      }
    } catch {
      setError("Erreur réseau.");
    } finally {
      setLoading(false);
    }
  }, [adminUser]);

  useEffect(() => {
    if (isAuthorized) {
      fetchAdmin();
      if (adminUser?.role === "content_manager") {
        setTab("content");
      }
    }
  }, [isAuthorized, adminUser?.role, fetchAdmin]);

  const sendAction = async (payload: Record<string, unknown>, successMsg: string) => {
    if (!adminUser) return false;
    setNotice("");
    setError("");
    const res = await fetch("/api/admin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || "Action refusée.");
      return false;
    }
    setNotice(successMsg);
    await fetchAdmin();
    await refreshCatalog();
    return true;
  };

  const handleAdminLogout = async () => {
    await fetch("/api/auth/admin", { method: "DELETE" });
    setAdminUser(null);
    setData(null);
  };

  const [adminEmailInput, setAdminEmailInput] = useState("");
  const [adminPasswordInput, setAdminPasswordInput] = useState("");
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [authError, setAuthError] = useState("");

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setAuthSubmitting(true);
    try {
      const res = await fetch("/api/auth/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: adminEmailInput.trim(),
          password: adminPasswordInput,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setAuthError(json.error || "Identifiants incorrects.");
        return;
      }
      setAdminUser(json.user);
      setAdminPasswordInput("");
    } catch {
      setAuthError("Erreur réseau.");
    } finally {
      setAuthSubmitting(false);
    }
  };

  if (checkingSession) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center text-sm text-zinc-600">
        Vérification de la session sécurisée...
      </div>
    );
  }

  // Access gate
  if (!isAuthorized) {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <div className="card-surface p-7 sm:p-8">
          <div className="text-center">
            <ShieldCheck className="mx-auto h-11 w-11 text-emeraldBrand-700" />
            <h1 className="mt-3 font-display text-2xl font-bold uppercase text-zinc-950">
              Back-office ZAMBIA STORE
            </h1>
            <p className="mt-1.5 text-xs text-zinc-500">
              Accès strictement réservé à l&apos;équipe d&apos;administration et éditoriale.
            </p>
          </div>

          {authError && (
            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700">
              {authError}
            </div>
          )}

          <form onSubmit={handleAdminLogin} className="mt-6 space-y-4">
            <div>
              <label className="text-xs font-bold text-zinc-800">Adresse e-mail</label>
              <input
                required
                type="email"
                value={adminEmailInput}
                onChange={(e) => setAdminEmailInput(e.target.value)}
                placeholder="admin@zambia-store.com"
                className="input-field mt-1"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-zinc-800">Mot de passe</label>
              <input
                required
                type="password"
                value={adminPasswordInput}
                onChange={(e) => setAdminPasswordInput(e.target.value)}
                placeholder="••••••••••••"
                className="input-field mt-1"
              />
            </div>
            <button
              type="submit"
              disabled={authSubmitting}
              className="btn-primary w-full uppercase tracking-wider"
            >
              {authSubmitting ? "Vérification..." : "Se connecter"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const tabs: Array<{ id: AdminTab; label: string; icon: React.ElementType; adminOnly?: boolean }> = [
    { id: "dashboard", label: "Tableau de bord", icon: LayoutDashboard, adminOnly: true },
    { id: "products", label: "Produits & Stocks", icon: Package, adminOnly: true },
    { id: "colors", label: "Couleurs", icon: Palette, adminOnly: true },
    { id: "orders", label: "Commandes", icon: ShoppingCart, adminOnly: true },
    { id: "tickets", label: "SAV", icon: MessageSquare, adminOnly: true },
    { id: "content", label: "Blog & Social", icon: BookOpen },
    { id: "settings", label: "Paramètres Boutique", icon: Settings, adminOnly: true },
    { id: "audit", label: "Utilisateurs & Audit", icon: ClipboardList, adminOnly: true },
  ];

  const visibleTabs = tabs.filter((t) => isAdmin || !t.adminOnly);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-sand-200 pb-5">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emeraldBrand-100 px-3 py-1 text-[11px] font-bold uppercase text-emeraldBrand-800">
            <ShieldCheck className="h-3.5 w-3.5" />
            Back-office • {adminUser?.role}
          </span>
          <h1 className="mt-2 font-display text-2xl font-bold text-obsidian-900 sm:text-3xl">
            Administration ZAMBIA STORE
          </h1>
        </div>
        <div className="flex items-center gap-3 text-right text-xs text-zinc-700">
          <div>
            <p className="font-semibold text-zinc-950">{adminUser?.fullName}</p>
            <p>{adminUser?.email}</p>
          </div>
          <button
            type="button"
            onClick={handleAdminLogout}
            className="btn-secondary min-h-0 px-3 py-2 text-xs"
          >
            <LogOut className="h-3.5 w-3.5" />
            Déconnexion
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-5 flex flex-wrap gap-2">
        {visibleTabs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition ${
              tab === item.id
                ? "bg-obsidian-900 text-white"
                : "border border-sand-300 bg-white text-obsidian-800 hover:border-obsidian-900"
            }`}
          >
            <item.icon className="h-3.5 w-3.5" />
            {item.label}
          </button>
        ))}
      </div>

      {notice && (
        <div className="mt-4 rounded-xl border border-emeraldBrand-700/30 bg-emeraldBrand-100 p-3 text-xs font-semibold text-emeraldBrand-800">
          ✓ {notice}
        </div>
      )}
      {error && (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700">
          {error}
        </div>
      )}

      {loading && !data ? (
        <div className="mt-8 text-sm text-obsidian-700">Chargement du back-office...</div>
      ) : !data ? null : (
        <div className="mt-6">
          {/* 1. DASHBOARD */}
          {tab === "dashboard" && isAdmin && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="card-surface p-5">
                  <p className="text-xs font-medium text-obsidian-700/70">Ventes de démonstration</p>
                  <p className="mt-2 font-display text-2xl font-bold text-obsidian-900">
                    {formatPrice(data.stats.demoRevenueCents, locale)}
                  </p>
                  <p className="mt-1 text-xs text-emeraldBrand-700">
                    {data.stats.totalOrders} commande(s)
                  </p>
                </div>
                <div className="card-surface p-5">
                  <p className="text-xs font-medium text-obsidian-700/70">Demandes SAV actives</p>
                  <p className="mt-2 font-display text-2xl font-bold text-obsidian-900">
                    {data.stats.openTickets}
                  </p>
                  <p className="mt-1 text-xs text-copper-600">Suivi en temps réel</p>
                </div>
                <div className="card-surface p-5">
                  <p className="text-xs font-medium text-obsidian-700/70">Alertes stock faible (≤ 3)</p>
                  <p className="mt-2 font-display text-2xl font-bold text-red-600">
                    {data.stats.lowStockCount}
                  </p>
                  <p className="mt-1 text-xs text-obsidian-700/70">Variantes à réapprovisionner</p>
                </div>
                <div className="card-surface p-5">
                  <p className="text-xs font-medium text-obsidian-700/70">Catalogue actif</p>
                  <p className="mt-2 font-display text-2xl font-bold text-obsidian-900">
                    {data.stats.totalProducts} produits
                  </p>
                  <p className="mt-1 text-xs text-obsidian-700/70">
                    {data.stats.publishedColors} couleurs publiées
                  </p>
                </div>
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                {/* Recent Orders */}
                <div className="card-surface p-5">
                  <h2 className="font-display text-lg font-bold text-obsidian-900">
                    Commandes récentes
                  </h2>
                  <div className="mt-4 space-y-2.5">
                    {data.orders.slice(0, 5).map((o) => (
                      <div
                        key={o.id}
                        className="flex items-center justify-between rounded-xl bg-sand-50 px-3.5 py-2.5 text-xs"
                      >
                        <div>
                          <p className="font-bold text-obsidian-900">{o.reference}</p>
                          <p className="text-obsidian-700/70">{o.customerName}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold">{formatPrice(o.totalCents, locale)}</p>
                          <p className="text-emeraldBrand-700">
                            {getOrderStatusLabel(o.status, locale)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Low Stock Alerts */}
                <div className="card-surface p-5">
                  <h2 className="flex items-center gap-2 font-display text-lg font-bold text-obsidian-900">
                    <AlertTriangle className="h-4 w-4 text-copper-600" />
                    Alertes de stock par variante
                  </h2>
                  <div className="mt-4 max-h-64 space-y-2 overflow-y-auto pr-1">
                    {data.lowStockVariants.slice(0, 10).map((v) => (
                      <div
                        key={v.id}
                        className="flex items-center justify-between rounded-xl bg-sand-50 px-3 py-2 text-xs"
                      >
                        <div>
                          <p className="font-semibold text-obsidian-900">{v.sku}</p>
                          <p className="text-[11px] text-obsidian-700/70">
                            Taille {v.size} • {v.material}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`rounded-full px-2 py-0.5 font-bold ${
                              v.stock === 0
                                ? "bg-red-100 text-red-700"
                                : "bg-amber-100 text-amber-800"
                            }`}
                          >
                            Stock : {v.stock}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              sendAction(
                                { action: "update_variant_stock", variantId: v.id, stock: 15 },
                                `Stock réapprovisionné (+15) pour ${v.sku}`
                              )
                            }
                            className="rounded-lg bg-obsidian-900 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-copper-600"
                          >
                            +15
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 2. PRODUCTS & VARIANTS */}
          {tab === "products" && isAdmin && (
            <div className="space-y-6">
              {/* Create Product Form */}
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const ok = await sendAction(
                    {
                      action: "create_product",
                      title: newProdTitle,
                      titleEn: newProdTitleEn || newProdTitle,
                      subtitle: newProdSubtitle,
                      description: newProdDesc,
                      category: newProdCat,
                      basePriceCents: Math.round(Number(newProdPrice) * 100),
                      grammageGsm: Number(newProdGsm),
                      designMotif: "copper_crest",
                      frontImage: newProdFrontImg || undefined,
                      backImage: newProdBackImg || undefined,
                    },
                    "Nouveau produit créé avec ses variantes par défaut."
                  );
                  if (ok) {
                    setNewProdTitle("");
                    setNewProdTitleEn("");
                    setNewProdFrontImg("");
                    setNewProdBackImg("");
                  }
                }}
                className="card-surface p-5"
              >
                <h2 className="flex items-center gap-2 font-display text-lg font-bold text-obsidian-900">
                  <Plus className="h-4 w-4 text-copper-600" />
                  Ajouter un produit au catalogue
                </h2>
                <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <input
                    required
                    value={newProdTitle}
                    onChange={(e) => setNewProdTitle(e.target.value)}
                    placeholder="Nom FR (ex: Tee-shirt Savane)"
                    className="input-field text-xs"
                  />
                  <input
                    value={newProdTitleEn}
                    onChange={(e) => setNewProdTitleEn(e.target.value)}
                    placeholder="Nom EN (ex: Savanna Tee)"
                    className="input-field text-xs"
                  />
                  <select
                    value={newProdCat}
                    onChange={(e) => setNewProdCat(e.target.value as Product["category"])}
                    className="input-field text-xs"
                  >
                    <option value="classique">Classique</option>
                    <option value="oversize">Oversize</option>
                    <option value="polo">Polo</option>
                    <option value="capsule">Capsule</option>
                  </select>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      required
                      type="number"
                      min={10}
                      max={300}
                      value={newProdPrice}
                      onChange={(e) => setNewProdPrice(e.target.value)}
                      placeholder="Prix €"
                      className="input-field text-xs"
                    />
                    <input
                      required
                      type="number"
                      min={120}
                      max={400}
                      value={newProdGsm}
                      onChange={(e) => setNewProdGsm(e.target.value)}
                      placeholder="g/m²"
                      className="input-field text-xs"
                    />
                  </div>
                </div>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <label className="flex flex-col gap-1 rounded-xl border border-dashed border-zinc-300 bg-zinc-50 p-3 text-xs">
                    <span className="font-bold text-zinc-800">
                      Photo Face (JPG/PNG/WEBP, max 5 Mo)
                    </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        const url = await uploadProductImage(f);
                        if (url) setNewProdFrontImg(url);
                      }}
                      className="text-[11px]"
                    />
                    {newProdFrontImg && (
                      <span className="text-[11px] font-semibold text-emeraldBrand-700">
                        ✓ Importée : {newProdFrontImg}
                      </span>
                    )}
                  </label>
                  <label className="flex flex-col gap-1 rounded-xl border border-dashed border-zinc-300 bg-zinc-50 p-3 text-xs">
                    <span className="font-bold text-zinc-800">
                      Photo Dos (optionnel)
                    </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        const url = await uploadProductImage(f);
                        if (url) setNewProdBackImg(url);
                      }}
                      className="text-[11px]"
                    />
                    {newProdBackImg && (
                      <span className="text-[11px] font-semibold text-emeraldBrand-700">
                        ✓ Importée : {newProdBackImg}
                      </span>
                    )}
                  </label>
                </div>

                <div className="mt-3 flex flex-wrap gap-3">
                  <input
                    required
                    value={newProdSubtitle}
                    onChange={(e) => setNewProdSubtitle(e.target.value)}
                    placeholder="Sous-titre"
                    className="input-field flex-1 text-xs"
                  />
                  <button type="submit" disabled={uploadingImg} className="btn-primary py-2 text-xs">
                    {uploadingImg ? "Upload..." : "Créer le produit"}
                  </button>
                </div>
              </form>

              {/* Product List with Full Edit, Variant Price/Stock & Delete */}
              <div className="space-y-4">
                <h2 className="font-display text-lg font-bold uppercase text-zinc-950">
                  Gestion du catalogue ({data.products.length} produits)
                </h2>
                {data.products.map((p) => {
                  const isEditing = editingProdId === p.id;
                  const showVariants = expandedVariantsProdId === p.id;
                  const prodVariants = data.variants.filter((v) => v.productId === p.id);

                  return (
                    <div key={p.id} className="card-surface p-5">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-display text-base font-bold text-zinc-950">
                              {p.title}
                            </h3>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                                p.status === "published"
                                  ? "bg-emeraldBrand-100 text-emeraldBrand-800"
                                  : "bg-zinc-200 text-zinc-700"
                              }`}
                            >
                              {p.status}
                            </span>
                            {p.featured && (
                              <span className="rounded-full bg-copper-100 px-2 py-0.5 text-[10px] font-bold text-copper-700">
                                Mis en avant
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-xs text-zinc-600">
                            {p.category.toUpperCase()} • {p.grammageGsm} g/m² • Prix de base :{" "}
                            <strong className="text-zinc-950">
                              {formatPrice(p.basePriceCents, locale)}
                            </strong>{" "}
                            • {prodVariants.length} variantes
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingProdId(isEditing ? null : p.id)}
                            className="btn-secondary min-h-0 px-3 py-1.5 text-xs"
                          >
                            {isEditing ? "Fermer l'édition" : "Modifier prix / infos"}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedVariantsProdId(showVariants ? null : p.id)
                            }
                            className="btn-secondary min-h-0 px-3 py-1.5 text-xs"
                          >
                            {showVariants ? "Masquer variantes" : "Prix & Stocks variantes"}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (
                                window.confirm(
                                  `Supprimer définitivement "${p.title}" et ses variantes ?`
                                )
                              ) {
                                sendAction(
                                  { action: "delete_product", productId: p.id },
                                  `Produit "${p.title}" supprimé.`
                                );
                              }
                            }}
                            className="rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700 hover:bg-red-100"
                          >
                            Supprimer
                          </button>
                        </div>
                      </div>

                      {/* Full Product Edit Form */}
                      {isEditing && (
                        <form
                          onSubmit={async (e) => {
                            e.preventDefault();
                            const fd = new FormData(e.currentTarget);
                            const ok = await sendAction(
                              {
                                action: "update_product",
                                productId: p.id,
                                title: String(fd.get("title") || p.title),
                                titleEn: String(fd.get("titleEn") || p.titleEn),
                                subtitle: String(fd.get("subtitle") || p.subtitle),
                                description: String(fd.get("description") || p.description),
                                category: String(fd.get("category") || p.category),
                                basePriceCents: Math.round(
                                  Number(fd.get("priceEur") || p.basePriceCents / 100) * 100
                                ),
                                grammageGsm: Number(fd.get("gsm") || p.grammageGsm),
                                status: String(fd.get("status") || p.status),
                                featured: fd.get("featured") === "on",
                                syncVariantsPrice: fd.get("syncVariantsPrice") === "on",
                              },
                              `Produit "${String(fd.get("title"))}" mis à jour !`
                            );
                            if (ok) setEditingProdId(null);
                          }}
                          className="mt-4 space-y-3 rounded-xl border border-zinc-200 bg-zinc-50 p-4"
                        >
                          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                            <div>
                              <label className="text-[11px] font-bold text-zinc-700">Nom FR</label>
                              <input
                                name="title"
                                required
                                defaultValue={p.title}
                                className="input-field mt-1 py-1.5 text-xs"
                              />
                            </div>
                            <div>
                              <label className="text-[11px] font-bold text-zinc-700">Nom EN</label>
                              <input
                                name="titleEn"
                                defaultValue={p.titleEn}
                                className="input-field mt-1 py-1.5 text-xs"
                              />
                            </div>
                            <div>
                              <label className="text-[11px] font-bold text-zinc-700">
                                Prix de base (€)
                              </label>
                              <input
                                name="priceEur"
                                type="number"
                                step="0.5"
                                min="5"
                                required
                                defaultValue={(p.basePriceCents / 100).toFixed(2)}
                                className="input-field mt-1 py-1.5 text-xs"
                              />
                            </div>
                            <div>
                              <label className="text-[11px] font-bold text-zinc-700">
                                Grammage (g/m²)
                              </label>
                              <input
                                name="gsm"
                                type="number"
                                min="120"
                                max="450"
                                required
                                defaultValue={p.grammageGsm}
                                className="input-field mt-1 py-1.5 text-xs"
                              />
                            </div>
                          </div>

                          <div className="grid gap-3 sm:grid-cols-3">
                            <div>
                              <label className="text-[11px] font-bold text-zinc-700">Catégorie</label>
                              <select
                                name="category"
                                defaultValue={p.category}
                                className="input-field mt-1 py-1.5 text-xs"
                              >
                                <option value="classique">Classique</option>
                                <option value="oversize">Oversize</option>
                                <option value="polo">Polo</option>
                                <option value="capsule">Capsule</option>
                              </select>
                            </div>
                            <div>
                              <label className="text-[11px] font-bold text-zinc-700">Statut</label>
                              <select
                                name="status"
                                defaultValue={p.status}
                                className="input-field mt-1 py-1.5 text-xs"
                              >
                                <option value="published">Publié</option>
                                <option value="draft">Brouillon</option>
                                <option value="archived">Archivé</option>
                              </select>
                            </div>
                            <div>
                              <label className="text-[11px] font-bold text-zinc-700">Sous-titre</label>
                              <input
                                name="subtitle"
                                required
                                defaultValue={p.subtitle}
                                className="input-field mt-1 py-1.5 text-xs"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="text-[11px] font-bold text-zinc-700">Description</label>
                            <textarea
                              name="description"
                              rows={2}
                              required
                              defaultValue={p.description}
                              className="input-field mt-1 text-xs"
                            />
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                            <div className="flex flex-wrap gap-4 text-xs">
                              <label className="flex items-center gap-1.5 font-semibold text-zinc-800">
                                <input
                                  type="checkbox"
                                  name="featured"
                                  defaultChecked={p.featured}
                                  className="accent-zinc-950"
                                />
                                Mettre en avant sur l&apos;accueil
                              </label>
                              <label className="flex items-center gap-1.5 font-semibold text-zinc-800">
                                <input
                                  type="checkbox"
                                  name="syncVariantsPrice"
                                  defaultChecked
                                  className="accent-zinc-950"
                                />
                                Répercuter le nouveau prix sur les variantes
                              </label>
                            </div>
                            <button type="submit" className="btn-primary min-h-0 px-4 py-2 text-xs">
                              Enregistrer les modifications
                            </button>
                          </div>
                        </form>
                      )}

                      {/* Variant-level Price & Stock Editor */}
                      {showVariants && (
                        <div className="mt-4 max-h-72 overflow-y-auto rounded-xl border border-zinc-200 bg-zinc-50 p-3">
                          <p className="mb-2 text-[11px] font-bold uppercase text-zinc-500">
                            Variantes (affichage des 24 premières — modifiez prix € & stock en direct)
                          </p>
                          <div className="space-y-1.5">
                            {prodVariants.slice(0, 24).map((v) => (
                              <form
                                key={v.id}
                                onSubmit={(e) => {
                                  e.preventDefault();
                                  const fd = new FormData(e.currentTarget);
                                  sendAction(
                                    {
                                      action: "update_variant_stock",
                                      variantId: v.id,
                                      stock: Number(fd.get("stock") || 0),
                                      priceCents: Math.round(
                                        Number(fd.get("priceEur") || v.priceCents / 100) * 100
                                      ),
                                    },
                                    `Variante ${v.sku} mise à jour.`
                                  );
                                }}
                                className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white px-3 py-2 text-xs shadow-xs"
                              >
                                <div className="min-w-0 flex-1">
                                  <span className="font-bold text-zinc-950">{v.sku}</span>
                                  <span className="ml-2 text-zinc-500">
                                    {v.size} • {v.style} • {v.material}
                                  </span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <label className="flex items-center gap-1 text-[11px]">
                                    €
                                    <input
                                      name="priceEur"
                                      type="number"
                                      step="0.5"
                                      min="5"
                                      defaultValue={(v.priceCents / 100).toFixed(2)}
                                      className="w-16 rounded border border-zinc-300 px-1.5 py-1 text-xs font-bold"
                                    />
                                  </label>
                                  <label className="flex items-center gap-1 text-[11px]">
                                    Stock
                                    <input
                                      name="stock"
                                      type="number"
                                      min="0"
                                      defaultValue={v.stock}
                                      className="w-14 rounded border border-zinc-300 px-1.5 py-1 text-xs font-bold"
                                    />
                                  </label>
                                  <button
                                    type="submit"
                                    className="rounded-lg bg-zinc-950 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-copper-600"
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
                })}
              </div>
            </div>
          )}

          {/* 3. COLORS MANAGEMENT (Section 5.2 & 6) */}
          {tab === "colors" && isAdmin && (
            <div className="space-y-6">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const ok = await sendAction(
                    {
                      action: "upsert_color",
                      commercialName: colorName,
                      commercialNameEn: colorNameEn || colorName,
                      hexCode: colorHex,
                      internalRef: colorRef,
                      status: colorStatus,
                    },
                    `Coloris "${colorName}" enregistré.`
                  );
                  if (ok) {
                    setColorName("");
                    setColorNameEn("");
                    setColorRef(`ZMB-COL-00${data.colors.length + 2}`);
                  }
                }}
                className="card-surface p-5"
              >
                <h2 className="font-display text-lg font-bold text-obsidian-900">
                  Créer / Publier un nom commercial de couleur
                </h2>
                <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                  <input
                    required
                    value={colorName}
                    onChange={(e) => setColorName(e.target.value)}
                    placeholder="Nom commercial FR"
                    className="input-field text-xs"
                  />
                  <input
                    value={colorNameEn}
                    onChange={(e) => setColorNameEn(e.target.value)}
                    placeholder="Nom commercial EN"
                    className="input-field text-xs"
                  />
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={colorHex}
                      onChange={(e) => setColorHex(e.target.value)}
                      className="h-9 w-12 cursor-pointer rounded-lg border border-sand-300"
                    />
                    <input
                      required
                      value={colorHex}
                      onChange={(e) => setColorHex(e.target.value)}
                      className="input-field text-xs"
                    />
                  </div>
                  <input
                    required
                    value={colorRef}
                    onChange={(e) => setColorRef(e.target.value)}
                    placeholder="Réf. interne"
                    className="input-field text-xs"
                  />
                  <select
                    value={colorStatus}
                    onChange={(e) => setColorStatus(e.target.value as ColorStatus)}
                    className="input-field text-xs"
                  >
                    <option value="draft">Brouillon</option>
                    <option value="validated">Validé</option>
                    <option value="published">Publié</option>
                    <option value="archived">Archivé</option>
                  </select>
                </div>
                <button type="submit" className="btn-primary mt-4 py-2 text-xs">
                  Enregistrer le coloris
                </button>
              </form>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {data.colors.map((c) => (
                  <div key={c.id} className="card-surface space-y-3 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <span
                          className="h-10 w-10 shrink-0 rounded-xl border border-black/15 shadow-inner"
                          style={{ backgroundColor: c.hexCode }}
                        />
                        <div>
                          <p className="text-sm font-bold text-zinc-950">{c.commercialName}</p>
                          <p className="text-[11px] text-zinc-500">
                            {c.internalRef} • {c.hexCode}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                          c.status === "published"
                            ? "bg-emeraldBrand-100 text-emeraldBrand-800"
                            : c.status === "validated"
                            ? "bg-copper-100 text-copper-700"
                            : "bg-zinc-100 text-zinc-600"
                        }`}
                      >
                        {c.status}
                      </span>
                    </div>

                    {/* Inline commercial name edit + 3-step validation workflow */}
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const fd = new FormData(e.currentTarget);
                        const nextName = String(fd.get("name") || c.commercialName).trim();
                        const nextHex = String(fd.get("hex") || c.hexCode).trim();
                        sendAction(
                          {
                            action: "upsert_color",
                            id: c.id,
                            commercialName: nextName,
                            commercialNameEn: c.commercialNameEn,
                            hexCode: nextHex,
                            internalRef: c.internalRef,
                            status: c.status,
                          },
                          `Appellation "${nextName}" mise à jour.`
                        );
                      }}
                      className="flex gap-1.5"
                    >
                      <input
                        name="name"
                        defaultValue={c.commercialName}
                        className="input-field min-h-0 flex-1 py-1 text-xs"
                        aria-label="Nom commercial"
                      />
                      <input
                        name="hex"
                        defaultValue={c.hexCode}
                        className="input-field min-h-0 w-20 py-1 text-xs"
                        aria-label="Code HEX"
                      />
                      <button
                        type="submit"
                        className="rounded-lg bg-zinc-100 px-2.5 py-1 text-[11px] font-bold text-zinc-900 hover:bg-zinc-200"
                      >
                        OK
                      </button>
                    </form>

                    <div className="flex flex-wrap gap-1.5 border-t border-zinc-100 pt-2">
                      {c.status !== "validated" && c.status !== "published" && (
                        <button
                          type="button"
                          onClick={() =>
                            sendAction(
                              {
                                action: "upsert_color",
                                id: c.id,
                                commercialName: c.commercialName,
                                commercialNameEn: c.commercialNameEn,
                                hexCode: c.hexCode,
                                internalRef: c.internalRef,
                                status: "validated",
                              },
                              `Nom commercial "${c.commercialName}" validé.`
                            )
                          }
                          className="rounded-lg bg-copper-100 px-2.5 py-1 text-[11px] font-bold text-copper-700 hover:bg-copper-200"
                        >
                          1. Valider
                        </button>
                      )}
                      {c.status !== "published" && (
                        <button
                          type="button"
                          onClick={() =>
                            sendAction(
                              {
                                action: "upsert_color",
                                id: c.id,
                                commercialName: c.commercialName,
                                commercialNameEn: c.commercialNameEn,
                                hexCode: c.hexCode,
                                internalRef: c.internalRef,
                                status: "published",
                              },
                              `Coloris "${c.commercialName}" publié sur la boutique.`
                            )
                          }
                          className="rounded-lg bg-emeraldBrand-700 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emeraldBrand-800"
                        >
                          2. Publier
                        </button>
                      )}
                      {c.status !== "archived" && (
                        <button
                          type="button"
                          onClick={() =>
                            sendAction(
                              {
                                action: "upsert_color",
                                id: c.id,
                                commercialName: c.commercialName,
                                commercialNameEn: c.commercialNameEn,
                                hexCode: c.hexCode,
                                internalRef: c.internalRef,
                                status: "archived",
                              },
                              `Coloris "${c.commercialName}" archivé.`
                            )
                          }
                          className="rounded-lg bg-zinc-100 px-2.5 py-1 text-[11px] font-semibold text-zinc-600 hover:bg-zinc-200"
                        >
                          Archiver
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 4. ORDERS */}
          {tab === "orders" && isAdmin && (
            <div className="space-y-4">
              {data.orders.map((ord) => (
                <div key={ord.id} className="card-surface p-5">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-display text-lg font-bold text-obsidian-900">
                          {ord.reference}
                        </h3>
                        <span className="rounded-full bg-copper-100 px-2.5 py-0.5 text-[11px] font-bold text-copper-700">
                          {getOrderStatusLabel(ord.status, locale)}
                        </span>
                      </div>
                      <p className="text-xs text-obsidian-700">
                        {ord.customerName} ({ord.customerEmail}) • {formatDate(ord.createdAt, locale)}
                      </p>
                      <p className="mt-1 text-xs font-semibold text-obsidian-900">
                        Total : {formatPrice(ord.totalCents, locale)} ({ord.items.length} ligne(s))
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        defaultValue={ord.status}
                        onChange={(e) =>
                          sendAction(
                            {
                              action: "update_order",
                              orderId: ord.id,
                              status: e.target.value as OrderStatus,
                              internalNotes: orderNotes[ord.id] ?? ord.internalNotes,
                            },
                            `Commande ${ord.reference} passée en "${e.target.value}".`
                          )
                        }
                        className="input-field w-48 py-1.5 text-xs"
                      >
                        <option value="brouillon">Brouillon</option>
                        <option value="en_attente_paiement">En attente paiement</option>
                        <option value="payee">Payée</option>
                        <option value="en_preparation">En préparation</option>
                        <option value="expediee">Expédiée</option>
                        <option value="livree">Livrée</option>
                        <option value="annulee">Annulée</option>
                        <option value="remboursee">Remboursée</option>
                      </select>
                      <Link
                        href={`/confirmation/${ord.trackingToken}`}
                        className="btn-secondary py-1.5 text-xs"
                      >
                        Voir reçu
                      </Link>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <input
                      type="text"
                      defaultValue={ord.internalNotes}
                      onChange={(e) =>
                        setOrderNotes((prev) => ({ ...prev, [ord.id]: e.target.value }))
                      }
                      placeholder="Note interne atelier..."
                      className="input-field flex-1 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        sendAction(
                          {
                            action: "update_order",
                            orderId: ord.id,
                            status: ord.status,
                            internalNotes: orderNotes[ord.id] ?? ord.internalNotes,
                          },
                          `Note interne enregistrée pour ${ord.reference}.`
                        )
                      }
                      className="btn-secondary py-1.5 text-xs"
                    >
                      Enregistrer note
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* 5. SAV TICKETS */}
          {tab === "tickets" && isAdmin && (
            <div className="space-y-4">
              {data.tickets.map((tkt) => (
                <div key={tkt.id} className="card-surface p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-xs font-bold text-copper-600">{tkt.ticketNumber}</span>
                      <h3 className="font-display text-lg font-bold text-obsidian-900">
                        {tkt.subject}
                      </h3>
                      <p className="text-xs text-obsidian-700">
                        {tkt.requesterName} ({tkt.requesterEmail})
                        {tkt.orderReference ? ` • Commande ${tkt.orderReference}` : ""}
                      </p>
                    </div>
                    <span className="rounded-full bg-sand-100 px-3 py-1 text-xs font-bold text-obsidian-900">
                      {getTicketStatusLabel(tkt.status, locale)}
                    </span>
                  </div>

                  <div className="mt-4 space-y-2">
                    {tkt.messages.map((m) => (
                      <div
                        key={m.id}
                        className={`rounded-xl p-3 text-xs ${
                          m.senderRole === "admin"
                            ? "bg-emeraldBrand-100/70 text-emeraldBrand-800"
                            : "bg-sand-50 text-obsidian-800"
                        }`}
                      >
                        <p className="font-semibold">
                          {m.senderName} • {formatDate(m.createdAt, locale)}
                        </p>
                        <p className="mt-1">{m.body}</p>
                      </div>
                    ))}
                  </div>

                  <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                    <input
                      type="text"
                      value={replyText[tkt.id] || ""}
                      onChange={(e) =>
                        setReplyText((prev) => ({ ...prev, [tkt.id]: e.target.value }))
                      }
                      placeholder="Répondre au client..."
                      className="input-field flex-1 text-xs"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        const ok = await sendAction(
                          {
                            action: "reply_ticket",
                            ticketId: tkt.id,
                            status: "reponse_envoyee" as TicketStatus,
                            replyBody: replyText[tkt.id] || "",
                          },
                          `Réponse envoyée sur ${tkt.ticketNumber}.`
                        );
                        if (ok) setReplyText((prev) => ({ ...prev, [tkt.id]: "" }));
                      }}
                      className="btn-primary py-2 text-xs"
                    >
                      Envoyer réponse
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        sendAction(
                          {
                            action: "reply_ticket",
                            ticketId: tkt.id,
                            status: "cloture" as TicketStatus,
                          },
                          `Ticket ${tkt.ticketNumber} clôturé.`
                        )
                      }
                      className="btn-secondary py-2 text-xs"
                    >
                      Clôturer
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* 6. BLOG & SOCIAL PUBLISHING (P1 + P2) */}
          {tab === "content" && (
            <div className="grid gap-6 lg:grid-cols-2">
              {/* New Bilingual Blog Post */}
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const ok = await sendAction(
                    {
                      action: "create_post",
                      titleFr: postTitleFr,
                      excerptFr: postExcerptFr,
                      contentFr: postContentFr,
                      titleEn: postTitleEn || postTitleFr,
                      excerptEn: postExcerptEn || postExcerptFr,
                      contentEn: postContentEn || postContentFr,
                      category: postCategory,
                      published: true,
                    },
                    "Article de blog bilingue publié !"
                  );
                  if (ok) {
                    setPostTitleFr("");
                    setPostExcerptFr("");
                    setPostContentFr("");
                    setPostTitleEn("");
                    setPostExcerptEn("");
                    setPostContentEn("");
                  }
                }}
                className="card-surface space-y-3 p-5"
              >
                <h2 className="font-display text-lg font-bold text-obsidian-900">
                  Publier un article de blog (FR / EN)
                </h2>
                <select
                  value={postCategory}
                  onChange={(e) => setPostCategory(e.target.value as BlogPost["category"])}
                  className="input-field text-xs"
                >
                  <option value="classique">Tee-shirts classiques</option>
                  <option value="oversize">Oversize</option>
                  <option value="entretien">Entretien</option>
                  <option value="atelier">Atelier</option>
                </select>
                <input
                  required
                  value={postTitleFr}
                  onChange={(e) => setPostTitleFr(e.target.value)}
                  placeholder="Titre FR *"
                  className="input-field text-xs"
                />
                <input
                  required
                  value={postExcerptFr}
                  onChange={(e) => setPostExcerptFr(e.target.value)}
                  placeholder="Résumé SEO FR *"
                  className="input-field text-xs"
                />
                <textarea
                  required
                  rows={3}
                  value={postContentFr}
                  onChange={(e) => setPostContentFr(e.target.value)}
                  placeholder="Contenu FR (un paragraphe par ligne) *"
                  className="input-field text-xs"
                />
                <input
                  value={postTitleEn}
                  onChange={(e) => setPostTitleEn(e.target.value)}
                  placeholder="Titre EN (optionnel)"
                  className="input-field text-xs"
                />
                <button type="submit" className="btn-primary py-2 text-xs">
                  Publier l&apos;article
                </button>
              </form>

              {/* Social Publishing Adapter Queue (Section 5.8) */}
              <div className="card-surface space-y-4 p-5">
                <div>
                  <h2 className="flex items-center gap-2 font-display text-lg font-bold text-obsidian-900">
                    <Share2 className="h-4 w-4 text-copper-600" />
                    Publication réseaux sociaux (Prototype P2)
                  </h2>
                  <p className="mt-1 text-xs text-obsidian-700/75">
                    File d&apos;adaptateurs API avec journal des envois. Les groupes Facebook étant restreints par les API officielles, un partage manuel / copier le lien est proposé en repli.
                  </p>
                </div>

                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const ok = await sendAction(
                      {
                        action: "queue_social",
                        platform: socialPlatform,
                        productSlug: socialProductSlug,
                        caption: socialCaption,
                      },
                      "Publication ajoutée à la file sociale (mode démo)."
                    );
                    if (ok) setSocialCaption("");
                  }}
                  className="space-y-2.5"
                >
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={socialPlatform}
                      onChange={(e) =>
                        setSocialPlatform(e.target.value as SocialQueueItem["platform"])
                      }
                      className="input-field text-xs"
                    >
                      <option value="instagram">Instagram</option>
                      <option value="facebook_group">Groupe Facebook (Repli manuel)</option>
                      <option value="tiktok">TikTok</option>
                      <option value="x">X / Twitter</option>
                    </select>
                    <select
                      value={socialProductSlug}
                      onChange={(e) => setSocialProductSlug(e.target.value)}
                      className="input-field text-xs"
                    >
                      {data.products.map((p) => (
                        <option key={p.id} value={p.slug}>
                          {p.title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <textarea
                    required
                    rows={2}
                    value={socialCaption}
                    onChange={(e) => setSocialCaption(e.target.value)}
                    placeholder="Légende de la publication..."
                    className="input-field text-xs"
                  />
                  <div className="flex gap-2">
                    <button type="submit" className="btn-primary py-2 text-xs">
                      Planifier / Simuler l&apos;envoi
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const url = `${window.location.origin}/produit/${socialProductSlug}`;
                        navigator.clipboard?.writeText(`${socialCaption}\n${url}`);
                        setNotice("Texte + lien produit copiés pour partage manuel !");
                      }}
                      className="btn-secondary py-2 text-xs"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Copier pour partage manuel
                    </button>
                  </div>
                </form>

                <div className="space-y-2 border-t border-sand-200 pt-3">
                  {data.socialQueue.map((s) => (
                    <div key={s.id} className="rounded-xl bg-sand-50 p-3 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-bold uppercase text-obsidian-900">{s.platform}</span>
                        <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-copper-700">
                          {s.status}
                        </span>
                      </div>
                      <p className="mt-1 text-obsidian-800">{s.caption}</p>
                      <p className="mt-1 text-[11px] text-obsidian-700/70">{s.note}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 7. STORE SETTINGS (100% pilotage boutique depuis le panel) */}
          {tab === "settings" && isAdmin && data.settings && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                sendAction(
                  {
                    action: "update_settings",
                    storeName: String(fd.get("storeName") || data.settings.storeName),
                    announcementFr: String(
                      fd.get("announcementFr") || data.settings.announcementFr
                    ),
                    announcementEn: String(
                      fd.get("announcementEn") || data.settings.announcementEn
                    ),
                    heroBadgeFr: String(fd.get("heroBadgeFr") || data.settings.heroBadgeFr),
                    heroTitleFr: String(fd.get("heroTitleFr") || data.settings.heroTitleFr),
                    heroSubtitleFr: String(
                      fd.get("heroSubtitleFr") || data.settings.heroSubtitleFr
                    ),
                    freeShippingThresholdCents: Math.round(
                      Number(fd.get("freeShippingEur") || 80) * 100
                    ),
                    standardShippingCents: Math.round(
                      Number(fd.get("standardShippingEur") || 4.9) * 100
                    ),
                    flocageFeeCents: Math.round(Number(fd.get("flocageEur") || 5) * 100),
                    badgeFeeCents: Math.round(Number(fd.get("badgeEur") || 3) * 100),
                    musicEnabled: fd.get("musicEnabled") === "on",
                    retargetingEnabled: fd.get("retargetingEnabled") === "on",
                    retargetingPromoCode: String(
                      fd.get("retargetingPromoCode") || data.settings.retargetingPromoCode
                    ),
                    supportEmail: String(fd.get("supportEmail") || data.settings.supportEmail),
                    bankIban: String(fd.get("bankIban") || data.settings.bankIban),
                    bankBic: String(fd.get("bankBic") || data.settings.bankBic),
                    promoCodes: promoDrafts,
                  },
                  "Tous les paramètres de la boutique ont été enregistrés et appliqués en direct !"
                );
              }}
              className="space-y-6"
            >
              {/* Identité & Vitrine */}
              <div className="card-surface p-6">
                <h2 className="font-display text-lg font-bold uppercase text-zinc-950">
                  Identité, Bandeau & Page d&apos;accueil
                </h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="text-xs font-bold text-zinc-700">Nom de la boutique</label>
                    <input
                      name="storeName"
                      required
                      defaultValue={data.settings.storeName}
                      className="input-field mt-1 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-zinc-700">Badge Hero (Accueil)</label>
                    <input
                      name="heroBadgeFr"
                      required
                      defaultValue={data.settings.heroBadgeFr}
                      className="input-field mt-1 text-xs"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-xs font-bold text-zinc-700">
                      Bandeau d&apos;annonce haut de page (FR)
                    </label>
                    <input
                      name="announcementFr"
                      required
                      defaultValue={data.settings.announcementFr}
                      className="input-field mt-1 text-xs"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-xs font-bold text-zinc-700">
                      Bandeau d&apos;annonce haut de page (EN)
                    </label>
                    <input
                      name="announcementEn"
                      required
                      defaultValue={data.settings.announcementEn}
                      className="input-field mt-1 text-xs"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-xs font-bold text-zinc-700">Titre principal Hero</label>
                    <input
                      name="heroTitleFr"
                      required
                      defaultValue={data.settings.heroTitleFr}
                      className="input-field mt-1 text-xs"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-xs font-bold text-zinc-700">Sous-titre Hero</label>
                    <textarea
                      name="heroSubtitleFr"
                      rows={2}
                      required
                      defaultValue={data.settings.heroSubtitleFr}
                      className="input-field mt-1 text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* Livraison, Personnalisation & Paiement */}
              <div className="card-surface p-6">
                <h2 className="font-display text-lg font-bold uppercase text-zinc-950">
                  Livraison, Tarifs Personnalisation & Coordonnées
                </h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <label className="text-xs font-bold text-zinc-700">
                      Livraison offerte dès (€)
                    </label>
                    <input
                      name="freeShippingEur"
                      type="number"
                      step="1"
                      min="0"
                      defaultValue={(data.settings.freeShippingThresholdCents / 100).toFixed(0)}
                      className="input-field mt-1 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-zinc-700">
                      Frais livraison standard (€)
                    </label>
                    <input
                      name="standardShippingEur"
                      type="number"
                      step="0.1"
                      min="0"
                      defaultValue={(data.settings.standardShippingCents / 100).toFixed(2)}
                      className="input-field mt-1 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-zinc-700">Tarif Flocage dos (€)</label>
                    <input
                      name="flocageEur"
                      type="number"
                      step="0.5"
                      min="0"
                      defaultValue={(data.settings.flocageFeeCents / 100).toFixed(2)}
                      className="input-field mt-1 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-zinc-700">Tarif Écusson (€)</label>
                    <input
                      name="badgeEur"
                      type="number"
                      step="0.5"
                      min="0"
                      defaultValue={(data.settings.badgeFeeCents / 100).toFixed(2)}
                      className="input-field mt-1 text-xs"
                    />
                  </div>
                </div>

                <div className="mt-4 grid gap-4 sm:grid-cols-3">
                  <div>
                    <label className="text-xs font-bold text-zinc-700">E-mail SAV officiel</label>
                    <input
                      name="supportEmail"
                      type="email"
                      required
                      defaultValue={data.settings.supportEmail}
                      className="input-field mt-1 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-zinc-700">IBAN Virement</label>
                    <input
                      name="bankIban"
                      required
                      defaultValue={data.settings.bankIban}
                      className="input-field mt-1 font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-zinc-700">BIC Virement</label>
                    <input
                      name="bankBic"
                      required
                      defaultValue={data.settings.bankBic}
                      className="input-field mt-1 font-mono text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* Codes Promo & Modules */}
              <div className="grid gap-6 lg:grid-cols-2">
                <div className="card-surface p-6">
                  <h2 className="font-display text-lg font-bold uppercase text-zinc-950">
                    Codes promotionnels ({promoDrafts.length})
                  </h2>
                  <div className="mt-3 space-y-2">
                    {promoDrafts.map((pm, idx) => (
                      <div
                        key={pm.code}
                        className="flex items-center justify-between rounded-xl bg-zinc-50 px-3 py-2 text-xs"
                      >
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={pm.active}
                            onChange={(e) =>
                              setPromoDrafts((prev) =>
                                prev.map((item, i) =>
                                  i === idx ? { ...item, active: e.target.checked } : item
                                )
                              )
                            }
                            className="accent-zinc-950"
                          />
                          <span className="font-mono font-bold text-zinc-950">{pm.code}</span>
                          <span className="rounded bg-emeraldBrand-100 px-1.5 py-0.5 text-[10px] font-bold text-emeraldBrand-800">
                            -{pm.discountPercent}%
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setPromoDrafts((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="text-red-600 hover:text-red-800"
                          aria-label="Supprimer code"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="mt-3 flex gap-2">
                    <input
                      type="text"
                      value={newPromoCode}
                      onChange={(e) => setNewPromoCode(e.target.value.toUpperCase())}
                      placeholder="Nouveau code (ex: VIP20)"
                      className="input-field min-h-0 flex-1 py-1.5 text-xs uppercase"
                    />
                    <input
                      type="number"
                      min={1}
                      max={80}
                      value={newPromoPct}
                      onChange={(e) => setNewPromoPct(e.target.value)}
                      className="input-field min-h-0 w-16 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const code = newPromoCode.trim().toUpperCase();
                        if (!code || promoDrafts.some((p) => p.code === code)) return;
                        setPromoDrafts((prev) => [
                          ...prev,
                          { code, discountPercent: Number(newPromoPct) || 10, active: true },
                        ]);
                        setNewPromoCode("");
                      }}
                      className="btn-secondary min-h-0 px-3 py-1.5 text-xs"
                    >
                      Ajouter
                    </button>
                  </div>
                </div>

                <div className="card-surface p-6 space-y-4">
                  <h2 className="font-display text-lg font-bold uppercase text-zinc-950">
                    Activation des modules
                  </h2>
                  <label className="flex items-center justify-between rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3 text-xs font-bold text-zinc-900">
                    <span>Ambiance musicale (lecteur dans le header)</span>
                    <input
                      type="checkbox"
                      name="musicEnabled"
                      defaultChecked={data.settings.musicEnabled}
                      className="h-4 w-4 accent-zinc-950"
                    />
                  </label>
                  <label className="flex items-center justify-between rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3 text-xs font-bold text-zinc-900">
                    <span>Retargeting paniers abandonnés</span>
                    <input
                      type="checkbox"
                      name="retargetingEnabled"
                      defaultChecked={data.settings.retargetingEnabled}
                      className="h-4 w-4 accent-zinc-950"
                    />
                  </label>
                  <div>
                    <label className="text-xs font-bold text-zinc-700">
                      Code promo affiché dans le rappel panier
                    </label>
                    <input
                      name="retargetingPromoCode"
                      defaultValue={data.settings.retargetingPromoCode}
                      className="input-field mt-1 font-mono text-xs uppercase"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end">
                <button type="submit" className="btn-primary px-8 uppercase tracking-wider">
                  Enregistrer tous les paramètres
                </button>
              </div>
            </form>
          )}

          {/* 8. USERS & AUDIT LOGS */}
          {tab === "audit" && isAdmin && (
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="card-surface p-5">
                <h2 className="flex items-center gap-2 font-display text-lg font-bold text-obsidian-900">
                  <Users className="h-4 w-4 text-copper-600" />
                  Utilisateurs & Rôles ({data.users.length})
                </h2>
                <div className="mt-4 space-y-2.5">
                  {data.users.map((u) => (
                    <div
                      key={u.id}
                      className="flex items-center justify-between rounded-xl bg-sand-50 px-3.5 py-2.5 text-xs"
                    >
                      <div>
                        <p className="font-bold text-obsidian-900">{u.fullName}</p>
                        <p className="text-obsidian-700/70">{u.email}</p>
                      </div>
                      <span className="rounded-full bg-white px-2.5 py-1 font-semibold uppercase text-emeraldBrand-800">
                        {u.role}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="card-surface p-5">
                <h2 className="font-display text-lg font-bold text-obsidian-900">
                  Journal des actions sensibles
                </h2>
                <div className="mt-4 max-h-80 space-y-2 overflow-y-auto pr-1">
                  {data.auditLogs.map((log) => (
                    <div key={log.id} className="rounded-xl bg-sand-50 p-3 text-xs">
                      <div className="flex justify-between gap-2">
                        <span className="font-bold text-obsidian-900">{log.action}</span>
                        <span className="text-[11px] text-obsidian-700/60">
                          {formatDate(log.createdAt, locale)}
                        </span>
                      </div>
                      <p className="mt-0.5 text-obsidian-700">{log.details}</p>
                      <p className="mt-0.5 text-[11px] text-obsidian-700/60">
                        Acteur : {log.actorEmail}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
