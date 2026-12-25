"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Heart,
  LogOut,
  MapPin,
  Package,
  ShieldCheck,
  User,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { formatDate, formatPrice, getOrderStatusLabel } from "@/lib/format";
import { Order } from "@/types/store";
import { ProductCard } from "@/components/ProductCard";

export default function AccountPage() {
  const {
    locale,
    currentUser,
    loginDemoAccount,
    logout,
    favorites,
    products,
    addToCart,
  } = useStore();

  const handleReorder = (ord: Order) => {
    for (const item of ord.items) {
      const prod = products.find((p) => p.id === item.productId);
      addToCart(
        {
          productId: item.productId,
          productSlug: prod?.slug || "tee-shirt-classique-lusaka",
          productTitle: item.productTitle,
          variantId: item.variantId,
          sku: item.sku,
          size: item.size,
          colorId: "col-obsidian",
          colorName: item.colorName,
          colorHex: item.colorHex,
          material: item.material,
          style: item.style,
          quantity: item.quantity,
          unitPriceCents: item.unitPriceCents,
          customPrintText: item.customPrintText,
          designMotif: prod?.designMotif || "minimal",
        },
        true
      );
    }
  };

  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [fullNameInput, setFullNameInput] = useState("");
  const [emailInput, setEmailInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");

  const handleCustomerAuth = (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailInput.trim()) return;
    const displayName =
      authMode === "register" && fullNameInput.trim()
        ? fullNameInput.trim()
        : emailInput.split("@")[0];
    loginDemoAccount("client", emailInput.trim(), displayName);
    setPasswordInput("");
  };

  const favoriteProducts = useMemo(
    () => products.filter((p) => favorites.includes(p.id)),
    [products, favorites]
  );

  useEffect(() => {
    if (!currentUser) {
      setOrders([]);
      return;
    }
    setLoadingOrders(true);
    fetch(
      `/api/orders?userId=${encodeURIComponent(currentUser.id)}&email=${encodeURIComponent(
        currentUser.email
      )}`
    )
      .then((r) => r.json())
      .then((d) => setOrders(d.orders || []))
      .catch(() => setOrders([]))
      .finally(() => setLoadingOrders(false));
  }, [currentUser]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-sand-200 pb-6">
        <div>
          <h1 className="font-display text-3xl font-bold text-obsidian-900">
            {locale === "fr" ? "Espace Client & Favoris" : "Customer Account & Favorites"}
          </h1>
          <p className="mt-1 text-sm text-obsidian-700/75">
            {locale === "fr"
              ? "Consultez uniquement vos propres commandes, vos adresses et vos articles favoris."
              : "View only your own orders, saved addresses, and favorite items."}
          </p>
        </div>
        {currentUser && (
          <button type="button" onClick={logout} className="btn-secondary text-xs">
            <LogOut className="h-3.5 w-3.5" />
            {locale === "fr" ? "Se déconnecter" : "Sign out"}
          </button>
        )}
      </div>

      {/* Official Customer Login / Register Form */}
      {!currentUser ? (
        <div className="card-surface mx-auto mt-8 max-w-md p-6 sm:p-8">
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-zinc-100 p-1">
            <button
              type="button"
              onClick={() => setAuthMode("login")}
              className={`rounded-lg py-2 text-xs font-bold transition ${
                authMode === "login" ? "bg-white text-zinc-950 shadow-xs" : "text-zinc-600"
              }`}
            >
              {locale === "fr" ? "Connexion" : "Sign In"}
            </button>
            <button
              type="button"
              onClick={() => setAuthMode("register")}
              className={`rounded-lg py-2 text-xs font-bold transition ${
                authMode === "register" ? "bg-white text-zinc-950 shadow-xs" : "text-zinc-600"
              }`}
            >
              {locale === "fr" ? "Créer un compte" : "Create Account"}
            </button>
          </div>

          <form onSubmit={handleCustomerAuth} className="mt-5 space-y-4">
            {authMode === "register" && (
              <div>
                <label className="text-xs font-bold text-zinc-800">
                  {locale === "fr" ? "Nom complet *" : "Full name *"}
                </label>
                <input
                  required
                  type="text"
                  value={fullNameInput}
                  onChange={(e) => setFullNameInput(e.target.value)}
                  placeholder="Amina Banda"
                  className="input-field mt-1"
                />
              </div>
            )}

            <div>
              <label className="text-xs font-bold text-zinc-800">E-mail *</label>
              <input
                required
                type="email"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="vous@exemple.com"
                className="input-field mt-1"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-zinc-800">
                {locale === "fr" ? "Mot de passe *" : "Password *"}
              </label>
              <input
                required
                minLength={6}
                type="password"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="••••••••"
                className="input-field mt-1"
              />
            </div>

            <button type="submit" className="btn-primary w-full uppercase tracking-wider">
              {authMode === "login"
                ? locale === "fr"
                  ? "Se connecter"
                  : "Sign In"
                : locale === "fr"
                ? "Créer mon compte"
                : "Create Account"}
            </button>
          </form>
        </div>
      ) : (
        <div className="mt-8 grid gap-6 lg:grid-cols-12">
          {/* Profile Card */}
          <div className="card-surface p-6 lg:col-span-4">
            <div className="flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-obsidian-900 font-display text-lg font-bold text-white">
                {currentUser.fullName.charAt(0)}
              </span>
              <div>
                <h2 className="font-display text-lg font-bold text-obsidian-900">
                  {currentUser.fullName}
                </h2>
                <p className="text-xs text-obsidian-700/75">{currentUser.email}</p>
              </div>
            </div>

            <div className="mt-4 inline-flex rounded-full bg-copper-100 px-3 py-1 text-xs font-semibold uppercase text-copper-700">
              Rôle : {currentUser.role}
            </div>

            {currentUser.addresses.length > 0 && (
              <div className="mt-5 border-t border-sand-200 pt-4 text-xs">
                <p className="flex items-center gap-1.5 font-semibold text-obsidian-900">
                  <MapPin className="h-3.5 w-3.5 text-copper-600" />
                  {locale === "fr" ? "Adresse enregistrée" : "Saved Address"}
                </p>
                <p className="mt-1 text-obsidian-700">
                  {currentUser.addresses[0].line1}
                  <br />
                  {currentUser.addresses[0].postalCode} {currentUser.addresses[0].city},{" "}
                  {currentUser.addresses[0].country}
                </p>
              </div>
            )}

            {(currentUser.role === "admin" || currentUser.role === "content_manager") && (
              <Link href="/zsadmin" className="btn-primary mt-5 w-full text-xs">
                <ShieldCheck className="h-4 w-4" />
                {locale === "fr" ? "Ouvrir le back-office" : "Open Back-office"}
              </Link>
            )}
          </div>

          {/* Orders List */}
          <div className="card-surface p-6 lg:col-span-8">
            <h2 className="flex items-center gap-2 font-display text-xl font-bold text-obsidian-900">
              <Package className="h-5 w-5 text-copper-600" />
              {locale === "fr" ? "Mes commandes" : "My Orders"}
            </h2>

            {loadingOrders ? (
              <p className="mt-4 text-xs text-obsidian-700">Chargement...</p>
            ) : orders.length === 0 ? (
              <div className="mt-4 rounded-xl bg-sand-50 p-6 text-center text-sm text-obsidian-700">
                {locale === "fr"
                  ? "Aucune commande associée à ce compte pour le moment."
                  : "No orders linked to this account yet."}
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {orders.map((ord) => (
                  <div
                    key={ord.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sand-200 bg-sand-50/70 p-4"
                  >
                    <div>
                      <p className="text-sm font-bold text-obsidian-900">{ord.reference}</p>
                      <p className="text-xs text-obsidian-700/70">
                        {formatDate(ord.createdAt, locale)} • {ord.items.length} article(s)
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-emeraldBrand-800 shadow-sm">
                        {getOrderStatusLabel(ord.status, locale)}
                      </span>
                      <span className="text-sm font-bold text-obsidian-900">
                        {formatPrice(ord.totalCents, locale)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleReorder(ord)}
                        className="rounded-lg bg-zinc-950 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-copper-600"
                      >
                        {locale === "fr" ? "Modifier / Recommander" : "Reorder / Adjust qty"}
                      </button>
                      <Link
                        href={`/confirmation/${ord.trackingToken}`}
                        className="text-xs font-semibold text-copper-600 hover:underline"
                      >
                        {locale === "fr" ? "Reçu" : "Receipt"}
                      </Link>
                      <Link
                        href={`/suivi?token=${ord.trackingToken}`}
                        className="text-xs font-semibold text-obsidian-900 hover:underline"
                      >
                        {locale === "fr" ? "Suivi" : "Track"}
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Favorites Section */}
      <section id="favoris" className="mt-12">
        <div className="flex items-center gap-2">
          <Heart className="h-5 w-5 text-copper-600" />
          <h2 className="font-display text-2xl font-bold text-obsidian-900">
            {locale === "fr" ? "Mes favoris" : "My Favorites"} ({favoriteProducts.length})
          </h2>
        </div>

        {favoriteProducts.length === 0 ? (
          <div className="card-surface mt-4 p-8 text-center text-sm text-obsidian-700">
            {locale === "fr"
              ? "Vous n'avez pas encore ajouté de pièce en favori. Cliquez sur le cœur sur n'importe quel produit."
              : "No favorites yet. Click the heart icon on any product to save it."}
          </div>
        ) : (
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {favoriteProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
