"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Heart,
  Loader2,
  LogOut,
  MapPin,
  Package,
  ShieldCheck,
  User,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { formatDate, formatPrice, getOrderStatusLabel } from "@/lib/format";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import { Order } from "@/types/store";
import { ProductCard } from "@/components/ProductCard";

export default function AccountPage() {
  const {
    locale,
    currentUser,
    authLoading,
    signUpCustomer,
    signInCustomer,
    resetCustomerPassword,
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
  const [authMode, setAuthMode] = useState<"login" | "register" | "reset">("login");
  const [fullNameInput, setFullNameInput] = useState("");
  const [phoneInput, setPhoneInput] = useState("");
  const [emailInput, setEmailInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [authError, setAuthError] = useState("");
  const [authSuccess, setAuthSuccess] = useState("");

  const handleCustomerAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setAuthSuccess("");
    if (!emailInput.trim()) return;

    setSubmitting(true);
    try {
      if (authMode === "reset") {
        const res = await resetCustomerPassword(emailInput.trim());
        if (!res.ok) {
          setAuthError(res.error || "Impossible d'envoyer le lien de réinitialisation.");
        } else {
          setAuthSuccess(
            locale === "fr"
              ? "Un lien de réinitialisation vient d'être envoyé à votre adresse e-mail."
              : "A password reset link has been sent to your email."
          );
        }
        return;
      }

      if (authMode === "register") {
        const res = await signUpCustomer({
          fullName: fullNameInput.trim(),
          email: emailInput.trim(),
          password: passwordInput,
          phone: phoneInput.trim() || undefined,
        });
        if (!res.ok) {
          setAuthError(res.error || "Erreur lors de la création du compte.");
        } else if (res.needsEmailConfirmation) {
          setAuthSuccess(
            locale === "fr"
              ? "Compte créé ! Vérifiez votre boîte e-mail pour confirmer votre adresse puis connectez-vous."
              : "Account created! Please check your inbox to confirm your email, then sign in."
          );
          setPasswordInput("");
          setAuthMode("login");
        } else {
          setPasswordInput("");
        }
        return;
      }

      const res = await signInCustomer({
        email: emailInput.trim(),
        password: passwordInput,
      });
      if (!res.ok) {
        setAuthError(res.error || "E-mail ou mot de passe incorrect.");
      } else {
        setPasswordInput("");
      }
    } finally {
      setSubmitting(false);
    }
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
    let cancelled = false;
    (async () => {
      setLoadingOrders(true);
      try {
        let accessToken: string | null = null;
        const sb = getSupabaseBrowserClient();
        if (sb) {
          const { data } = await sb.auth.getSession();
          accessToken = data.session?.access_token ?? null;
        }
        const res = await fetch(
          `/api/orders?userId=${encodeURIComponent(currentUser.id)}&email=${encodeURIComponent(
            currentUser.email
          )}`,
          {
            cache: "no-store",
            headers: accessToken
              ? { Authorization: `Bearer ${accessToken}` }
              : undefined,
          }
        );
        const data = await res.json().catch(() => ({}));
        if (!cancelled) {
          setOrders(res.ok ? data.orders || [] : []);
        }
      } catch {
        if (!cancelled) setOrders([]);
      } finally {
        if (!cancelled) setLoadingOrders(false);
      }
    })();
    return () => {
      cancelled = true;
    };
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
      {authLoading ? (
        <div className="mx-auto mt-12 flex max-w-md items-center justify-center gap-2 py-12 text-sm text-zinc-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>{locale === "fr" ? "Vérification de votre session..." : "Checking session..."}</span>
        </div>
      ) : !currentUser ? (
        <div className="card-surface mx-auto mt-8 max-w-md p-6 sm:p-8">
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-zinc-100 p-1">
            <button
              type="button"
              onClick={() => {
                setAuthMode("login");
                setAuthError("");
                setAuthSuccess("");
              }}
              className={`rounded-lg py-2 text-xs font-bold transition ${
                authMode === "login" ? "bg-white text-zinc-950 shadow-xs" : "text-zinc-600"
              }`}
            >
              {locale === "fr" ? "Connexion" : "Sign In"}
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode("register");
                setAuthError("");
                setAuthSuccess("");
              }}
              className={`rounded-lg py-2 text-xs font-bold transition ${
                authMode === "register" ? "bg-white text-zinc-950 shadow-xs" : "text-zinc-600"
              }`}
            >
              {locale === "fr" ? "Créer un compte" : "Create Account"}
            </button>
          </div>

          {authError && (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{authError}</span>
            </div>
          )}

          {authSuccess && (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-emeraldBrand-700/25 bg-emeraldBrand-100/70 p-3 text-xs font-medium text-emeraldBrand-800">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{authSuccess}</span>
            </div>
          )}

          <form onSubmit={handleCustomerAuth} className="mt-5 space-y-4">
            {authMode === "register" && (
              <>
                <div>
                  <label className="text-xs font-bold text-zinc-800">
                    {locale === "fr" ? "Nom complet *" : "Full name *"}
                  </label>
                  <input
                    required
                    type="text"
                    value={fullNameInput}
                    onChange={(e) => setFullNameInput(e.target.value)}
                    className="input-field mt-1"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-zinc-800">
                    {locale === "fr" ? "Téléphone (optionnel)" : "Phone (optional)"}
                  </label>
                  <input
                    type="tel"
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    className="input-field mt-1"
                  />
                </div>
              </>
            )}

            <div>
              <label className="text-xs font-bold text-zinc-800">E-mail *</label>
              <input
                required
                type="email"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                className="input-field mt-1"
              />
            </div>

            {authMode !== "reset" && (
              <div>
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-zinc-800">
                    {locale === "fr" ? "Mot de passe *" : "Password *"}
                  </label>
                  {authMode === "login" && (
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode("reset");
                        setAuthError("");
                        setAuthSuccess("");
                      }}
                      className="text-[11px] font-semibold text-copper-700 hover:underline"
                    >
                      {locale === "fr" ? "Mot de passe oublié ?" : "Forgot password?"}
                    </button>
                  )}
                </div>
                <div className="relative mt-1">
                  <input
                    required
                    minLength={6}
                    type={showPassword ? "text" : "password"}
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    className="input-field pr-11"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute inset-y-0 right-0 flex items-center justify-center px-3.5 text-zinc-500 transition hover:text-zinc-900"
                    aria-label={
                      showPassword
                        ? locale === "fr"
                          ? "Masquer le mot de passe"
                          : "Hide password"
                        : locale === "fr"
                        ? "Afficher le mot de passe"
                        : "Show password"
                    }
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="btn-primary w-full uppercase tracking-wider disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {authMode === "login"
                ? locale === "fr"
                  ? "Se connecter"
                  : "Sign In"
                : authMode === "register"
                ? locale === "fr"
                  ? "Créer mon compte"
                  : "Create Account"
                : locale === "fr"
                ? "Envoyer le lien de réinitialisation"
                : "Send reset link"}
            </button>

            {authMode === "reset" && (
              <button
                type="button"
                onClick={() => {
                  setAuthMode("login");
                  setAuthError("");
                  setAuthSuccess("");
                }}
                className="w-full text-center text-xs font-semibold text-zinc-500 hover:text-zinc-900"
              >
                {locale === "fr" ? "Retour à la connexion" : "Back to sign in"}
              </button>
            )}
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

            <div className="mt-4 inline-flex rounded-full bg-copper-100 px-3 py-1 text-xs font-semibold text-copper-700">
              {locale === "fr" ? "Membre ZAMBIA STORE" : "ZAMBIA STORE Member"}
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
