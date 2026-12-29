"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Heart,
  LayoutDashboard,
  Loader2,
  Lock,
  LogOut,
  Mail,
  MapPin,
  Package,
  Phone,
  Plus,
  Save,
  ShieldCheck,
  Trash2,
  User,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { formatDate, formatPrice, getOrderStatusLabel } from "@/lib/format";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import { Locale, Order, ShippingAddress } from "@/types/store";
import { ProductCard } from "@/components/ProductCard";

type AccountTab = "overview" | "orders" | "addresses" | "favorites" | "profile";

type Feedback = { type: "ok" | "err"; text: string };

const ORDER_STATUS_STYLES: Record<string, string> = {
  brouillon: "border-zinc-200 bg-zinc-100 text-zinc-700",
  en_attente_paiement: "border-amber-200 bg-amber-50 text-amber-700",
  payee: "border-emerald-200 bg-emerald-50 text-emerald-700",
  en_preparation: "border-amber-200 bg-amber-50 text-amber-700",
  expediee: "border-sky-200 bg-sky-50 text-sky-700",
  livree: "border-emerald-200 bg-emerald-50 text-emerald-700",
  annulee: "border-red-200 bg-red-50 text-red-700",
  remboursee: "border-red-200 bg-red-50 text-red-700",
};

const EMPTY_ADDRESS = {
  fullName: "",
  line1: "",
  line2: "",
  postalCode: "",
  city: "",
  country: "",
};

function FeedbackBanner({ feedback }: { feedback: Feedback }) {
  return (
    <div
      className={`flex items-start gap-2 rounded-xl border p-3 text-xs font-medium ${
        feedback.type === "ok"
          ? "border-emeraldBrand-700/25 bg-emeraldBrand-100/70 text-emeraldBrand-800"
          : "border-red-200 bg-red-50 text-red-700"
      }`}
    >
      {feedback.type === "ok" ? (
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
      ) : (
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
      )}
      <span>{feedback.text}</span>
    </div>
  );
}

function AuthShell({
  locale,
  children,
}: {
  locale: Locale;
  children: React.ReactNode;
}) {
  const isFr = locale === "fr";
  return (
    <div className="mx-auto mt-8 grid max-w-5xl overflow-hidden rounded-3xl border border-sand-200 bg-white shadow-[0_30px_80px_-40px_rgba(10,10,11,0.45)] lg:grid-cols-[1.05fr_1fr]">
      <div className="relative hidden flex-col justify-between overflow-hidden bg-obsidian-900 p-10 text-white lg:flex">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-copper-500/25 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-emeraldBrand-500/15 blur-3xl"
        />
        <div className="relative">
          <p className="text-[11px] font-semibold uppercase tracking-[0.32em] text-copper-300">
            ZAMBIA STORE
          </p>
          <h2 className="mt-5 font-display text-3xl font-bold leading-tight">
            {isFr
              ? "Votre vestiaire, votre histoire, en un seul endroit."
              : "Your wardrobe, your story, all in one place."}
          </h2>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/65">
            {isFr
              ? "Retrouvez vos commandes, suivez vos livraisons et gardez vos pièces favorites toujours à portée de main."
              : "Track your orders, follow your deliveries and keep your favorite pieces close at hand."}
          </p>
          <ul className="mt-8 space-y-3 text-sm text-white/80">
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-copper-300" />
              {isFr
                ? "Historique complet de vos commandes"
                : "Complete order history"}
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-copper-300" />
              {isFr
                ? "Suivi de livraison en temps réel"
                : "Real-time delivery tracking"}
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-copper-300" />
              {isFr
                ? "Favoris et adresses synchronisés"
                : "Synced favorites and addresses"}
            </li>
          </ul>
        </div>
        <p className="relative text-xs text-white/40">
          {isFr
            ? "Paiement sécurisé • Livraison suivie • Service client dédié"
            : "Secure payment • Tracked delivery • Dedicated support"}
        </p>
      </div>
      <div className="p-6 sm:p-10">{children}</div>
    </div>
  );
}

export default function AccountPage() {
  const {
    locale,
    currentUser,
    authLoading,
    passwordRecovery,
    signUpCustomer,
    signInCustomer,
    resetCustomerPassword,
    updateCustomerPassword,
    updateCustomerProfile,
    logout,
    favorites,
    products,
    addToCart,
  } = useStore();

  const isFr = locale === "fr";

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
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [recoverySubmitting, setRecoverySubmitting] = useState(false);

  const [activeTab, setActiveTab] = useState<AccountTab>("overview");

  const [profileName, setProfileName] = useState("");
  const [profilePhone, setProfilePhone] = useState("");
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState<Feedback | null>(null);

  const [securityNewPassword, setSecurityNewPassword] = useState("");
  const [securityConfirmPassword, setSecurityConfirmPassword] = useState("");
  const [securitySaving, setSecuritySaving] = useState(false);
  const [securityFeedback, setSecurityFeedback] = useState<Feedback | null>(null);

  const [showAddressForm, setShowAddressForm] = useState(false);
  const [addressForm, setAddressForm] = useState(EMPTY_ADDRESS);
  const [addressSaving, setAddressSaving] = useState(false);
  const [addressFeedback, setAddressFeedback] = useState<Feedback | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const queryParams = new URLSearchParams(window.location.search);
    const errorDescription =
      hashParams.get("error_description") || queryParams.get("error_description");
    if (errorDescription) {
      setAuthError(errorDescription);
      setAuthMode("reset");
    }
  }, []);

  useEffect(() => {
    if (!currentUser) return;
    setProfileName(currentUser.fullName);
    setProfilePhone(currentUser.phone || "");
  }, [currentUser]);

  useEffect(() => {
    const applyHash = () => {
      const hash = window.location.hash.replace("#", "").toLowerCase();
      if (hash === "favoris") setActiveTab("favorites");
      else if (hash === "commandes") setActiveTab("orders");
      else if (hash === "adresses") setActiveTab("addresses");
      else if (hash === "profil" || hash === "securite") setActiveTab("profile");
    };
    applyHash();
    window.addEventListener("hashchange", applyHash);
    return () => window.removeEventListener("hashchange", applyHash);
  }, []);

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

  const handlePasswordUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setAuthSuccess("");
    if (newPassword.length < 6) {
      setAuthError(
        isFr
          ? "Le mot de passe doit contenir au moins 6 caractères."
          : "Password must be at least 6 characters."
      );
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setAuthError(
        isFr
          ? "Les deux mots de passe ne correspondent pas."
          : "Passwords do not match."
      );
      return;
    }
    setRecoverySubmitting(true);
    try {
      const res = await updateCustomerPassword(newPassword);
      if (!res.ok) {
        setAuthError(
          res.error ||
            (isFr
              ? "Impossible de modifier le mot de passe."
              : "Unable to update password.")
        );
      } else {
        setNewPassword("");
        setConfirmNewPassword("");
        setAuthSuccess(
          isFr
            ? "Mot de passe mis à jour. Vous êtes maintenant connecté(e)."
            : "Password updated. You are now signed in."
        );
      }
    } finally {
      setRecoverySubmitting(false);
    }
  };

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
            isFr
              ? "Un lien de réinitialisation vient d'être envoyé à votre adresse e-mail (vérifiez aussi les spams)."
              : "A password reset link has been sent to your email (check spam too)."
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
            isFr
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

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileFeedback(null);
    setProfileSaving(true);
    try {
      const res = await updateCustomerProfile({
        fullName: profileName,
        phone: profilePhone,
      });
      if (!res.ok) {
        setProfileFeedback({
          type: "err",
          text: res.error || (isFr ? "Impossible d'enregistrer vos informations." : "Unable to save your details."),
        });
      } else {
        setProfileFeedback({
          type: "ok",
          text: isFr ? "Vos informations ont bien été enregistrées." : "Your details have been saved.",
        });
      }
    } finally {
      setProfileSaving(false);
    }
  };

  const handleSecurityPasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setSecurityFeedback(null);
    if (securityNewPassword.length < 6) {
      setSecurityFeedback({
        type: "err",
        text: isFr
          ? "Le mot de passe doit contenir au moins 6 caractères."
          : "Password must be at least 6 characters.",
      });
      return;
    }
    if (securityNewPassword !== securityConfirmPassword) {
      setSecurityFeedback({
        type: "err",
        text: isFr ? "Les deux mots de passe ne correspondent pas." : "Passwords do not match.",
      });
      return;
    }
    setSecuritySaving(true);
    try {
      const res = await updateCustomerPassword(securityNewPassword);
      if (!res.ok) {
        setSecurityFeedback({
          type: "err",
          text: res.error || (isFr ? "Impossible de modifier le mot de passe." : "Unable to update password."),
        });
      } else {
        setSecurityNewPassword("");
        setSecurityConfirmPassword("");
        setSecurityFeedback({
          type: "ok",
          text: isFr ? "Mot de passe mis à jour avec succès." : "Password updated successfully.",
        });
      }
    } finally {
      setSecuritySaving(false);
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    setAddressFeedback(null);
    if (
      addressForm.fullName.trim().length < 2 ||
      addressForm.line1.trim().length < 3 ||
      addressForm.postalCode.trim().length < 2 ||
      addressForm.city.trim().length < 2 ||
      addressForm.country.trim().length < 2
    ) {
      setAddressFeedback({
        type: "err",
        text: isFr
          ? "Merci de compléter tous les champs obligatoires."
          : "Please fill in all required fields.",
      });
      return;
    }
    const newAddress: ShippingAddress = {
      fullName: addressForm.fullName.trim(),
      line1: addressForm.line1.trim(),
      ...(addressForm.line2.trim() ? { line2: addressForm.line2.trim() } : {}),
      postalCode: addressForm.postalCode.trim(),
      city: addressForm.city.trim(),
      country: addressForm.country.trim(),
    };
    setAddressSaving(true);
    try {
      const res = await updateCustomerProfile({
        fullName: currentUser.fullName,
        phone: currentUser.phone,
        addresses: [...currentUser.addresses, newAddress],
      });
      if (!res.ok) {
        setAddressFeedback({
          type: "err",
          text: res.error || (isFr ? "Impossible d'ajouter cette adresse." : "Unable to add this address."),
        });
      } else {
        setAddressForm(EMPTY_ADDRESS);
        setShowAddressForm(false);
        setAddressFeedback({
          type: "ok",
          text: isFr ? "Adresse ajoutée à votre carnet." : "Address added to your address book.",
        });
      }
    } finally {
      setAddressSaving(false);
    }
  };

  const handleRemoveAddress = async (index: number) => {
    if (!currentUser) return;
    setAddressFeedback(null);
    setAddressSaving(true);
    try {
      const nextAddresses = currentUser.addresses.filter((_, i) => i !== index);
      const res = await updateCustomerProfile({
        fullName: currentUser.fullName,
        phone: currentUser.phone,
        addresses: nextAddresses,
      });
      if (!res.ok) {
        setAddressFeedback({
          type: "err",
          text: res.error || (isFr ? "Impossible de supprimer cette adresse." : "Unable to remove this address."),
        });
      } else {
        setAddressFeedback({
          type: "ok",
          text: isFr ? "Adresse supprimée." : "Address removed.",
        });
      }
    } finally {
      setAddressSaving(false);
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

  const selectTab = useCallback((tab: AccountTab) => {
    setActiveTab(tab);
    try {
      const hash =
        tab === "favorites"
          ? "favoris"
          : tab === "orders"
          ? "commandes"
          : tab === "addresses"
          ? "adresses"
          : tab === "profile"
          ? "profil"
          : "";
      window.history.replaceState(
        null,
        "",
        hash ? `#${hash}` : window.location.pathname
      );
    } catch {
      // Ignore
    }
  }, []);

  const totalSpentCents = useMemo(
    () =>
      orders
        .filter((o) => !["annulee", "remboursee"].includes(o.status))
        .reduce((sum, o) => sum + o.totalCents, 0),
    [orders]
  );
  const activeOrdersCount = useMemo(
    () =>
      orders.filter(
        (o) => !["livree", "annulee", "remboursee"].includes(o.status)
      ).length,
    [orders]
  );
  const latestOrder = orders[0];

  const renderOrderCard = (ord: Order, compact = false) => {
    const badgeClass =
      ORDER_STATUS_STYLES[ord.status] ||
      "border-zinc-200 bg-zinc-100 text-zinc-700";
    return (
      <div
        key={ord.id}
        className="rounded-2xl border border-sand-200 bg-white p-4 sm:p-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-mono text-sm font-bold text-obsidian-900">
                {ord.reference}
              </p>
              <span
                className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${badgeClass}`}
              >
                {getOrderStatusLabel(ord.status, locale)}
              </span>
            </div>
            <p className="mt-1 text-xs text-obsidian-700/60">
              {formatDate(ord.createdAt, locale)} • {ord.items.length} article(s)
            </p>
          </div>
          <p className="text-base font-bold text-obsidian-900">
            {formatPrice(ord.totalCents, locale)}
          </p>
        </div>

        {!compact && ord.items.length > 0 && (
          <div className="mt-3 space-y-1.5 rounded-xl bg-sand-50/70 p-3 text-xs text-obsidian-700">
            {ord.items.map((it, idx) => (
              <div
                key={`${ord.id}-${idx}`}
                className="flex items-center justify-between gap-3"
              >
                <span className="min-w-0 truncate">
                  <span className="font-semibold text-obsidian-900">
                    {it.quantity}× {it.productTitle}
                  </span>{" "}
                  · {it.size} · {it.colorName}
                  {it.customPrintText ? ` · Flocage : ${it.customPrintText}` : ""}
                </span>
                <span className="shrink-0 font-semibold">
                  {formatPrice(it.unitPriceCents * it.quantity, locale)}
                </span>
              </div>
            ))}
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Link
            href={`/suivi?token=${ord.trackingToken}`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-950 px-3 py-1.5 text-[11px] font-semibold text-white transition hover:bg-copper-600"
          >
            {isFr ? "Suivre" : "Track"}
          </Link>
          <Link
            href={`/confirmation/${ord.trackingToken}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-sand-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-obsidian-800 transition hover:border-obsidian-900"
          >
            {isFr ? "Reçu" : "Receipt"}
          </Link>
          <button
            type="button"
            onClick={() => handleReorder(ord)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-copper-200 bg-copper-50 px-3 py-1.5 text-[11px] font-semibold text-copper-700 transition hover:bg-copper-100"
          >
            {isFr ? "Recommander" : "Reorder"}
          </button>
        </div>
      </div>
    );
  };

  const tabs: Array<{
    id: AccountTab;
    label: string;
    icon: React.ElementType;
    count?: number;
  }> = [
    {
      id: "overview",
      label: isFr ? "Vue d'ensemble" : "Overview",
      icon: LayoutDashboard,
    },
    {
      id: "orders",
      label: isFr ? "Mes commandes" : "My orders",
      icon: Package,
      count: orders.length,
    },
    {
      id: "addresses",
      label: isFr ? "Adresses" : "Addresses",
      icon: MapPin,
      count: currentUser?.addresses.length ?? 0,
    },
    {
      id: "favorites",
      label: isFr ? "Favoris" : "Favorites",
      icon: Heart,
      count: favoriteProducts.length,
    },
    {
      id: "profile",
      label: isFr ? "Profil & sécurité" : "Profile & security",
      icon: ShieldCheck,
    },
  ];

  const memberSince = (() => {
    if (!currentUser?.createdAt) return "";
    const d = new Date(currentUser.createdAt);
    return Number.isNaN(d.getTime()) ? "" : String(d.getFullYear());
  })();

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-12">
      {/* Guest / auth screens */}
      {!currentUser && !authLoading && !passwordRecovery && (
        <AuthShell locale={locale}>
          <div className="mx-auto w-full max-w-md">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-copper-600">
              {isFr ? "Espace client" : "Customer account"}
            </p>
            <h1 className="mt-2 font-display text-2xl font-bold text-obsidian-900 sm:text-3xl">
              {authMode === "login"
                ? isFr
                  ? "Bon retour parmi nous"
                  : "Welcome back"
                : authMode === "register"
                ? isFr
                  ? "Rejoignez l'atelier ZAMBIA"
                  : "Join the ZAMBIA atelier"
                : isFr
                ? "Réinitialiser votre mot de passe"
                : "Reset your password"}
            </h1>
            <p className="mt-2 text-sm text-obsidian-700/70">
              {authMode === "login"
                ? isFr
                  ? "Connectez-vous pour retrouver vos commandes, adresses et favoris."
                  : "Sign in to access your orders, addresses and favorites."
                : authMode === "register"
                ? isFr
                  ? "Créez votre compte en quelques secondes, sans engagement."
                  : "Create your account in seconds, no commitment."
                : isFr
                  ? "Saisissez votre e-mail : nous vous enverrons un lien sécurisé."
                  : "Enter your email: we will send you a secure link."}
            </p>

            {authError && (
              <div className="mt-4">
                <FeedbackBanner feedback={{ type: "err", text: authError }} />
              </div>
            )}
            {authSuccess && (
              <div className="mt-4">
                <FeedbackBanner feedback={{ type: "ok", text: authSuccess }} />
              </div>
            )}

            {authMode !== "reset" && (
              <div className="mt-6 grid grid-cols-2 gap-2 rounded-xl bg-zinc-100 p-1">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode("login");
                    setAuthError("");
                    setAuthSuccess("");
                  }}
                  className={`rounded-lg py-2 text-xs font-bold transition ${
                    authMode === "login"
                      ? "bg-white text-zinc-950 shadow-xs"
                      : "text-zinc-600"
                  }`}
                >
                  {isFr ? "Connexion" : "Sign In"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode("register");
                    setAuthError("");
                    setAuthSuccess("");
                  }}
                  className={`rounded-lg py-2 text-xs font-bold transition ${
                    authMode === "register"
                      ? "bg-white text-zinc-950 shadow-xs"
                      : "text-zinc-600"
                  }`}
                >
                  {isFr ? "Créer un compte" : "Create Account"}
                </button>
              </div>
            )}

            <form onSubmit={handleCustomerAuth} className="mt-5 space-y-4">
              {authMode === "register" && (
                <>
                  <div>
                    <label className="text-xs font-bold text-zinc-800">
                      {isFr ? "Nom complet *" : "Full name *"}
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
                      {isFr ? "Téléphone (optionnel)" : "Phone (optional)"}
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
                  autoComplete="email"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  className="input-field mt-1"
                />
              </div>

              {authMode !== "reset" && (
                <div>
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-zinc-800">
                      {isFr ? "Mot de passe *" : "Password *"}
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
                        {isFr ? "Mot de passe oublié ?" : "Forgot password?"}
                      </button>
                    )}
                  </div>
                  <div className="relative mt-1">
                    <input
                      required
                      minLength={6}
                      autoComplete={
                        authMode === "register"
                          ? "new-password"
                          : "current-password"
                      }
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
                          ? isFr
                            ? "Masquer le mot de passe"
                            : "Hide password"
                          : isFr
                          ? "Afficher le mot de passe"
                          : "Show password"
                      }
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="btn-primary w-full py-3 uppercase tracking-wider disabled:opacity-60"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {authMode === "login"
                  ? isFr
                    ? "Se connecter"
                    : "Sign In"
                  : authMode === "register"
                  ? isFr
                    ? "Créer mon compte"
                    : "Create Account"
                  : isFr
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
                  {isFr ? "Retour à la connexion" : "Back to sign in"}
                </button>
              )}
            </form>
          </div>
        </AuthShell>
      )}

      {authLoading && (
        <div className="mx-auto mt-16 flex max-w-md items-center justify-center gap-2 py-16 text-sm text-zinc-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>
            {isFr ? "Vérification de votre session..." : "Checking session..."}
          </span>
        </div>
      )}

      {passwordRecovery && (
        <AuthShell locale={locale}>
          <div className="mx-auto w-full max-w-md">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-copper-600">
              {isFr ? "Sécurité du compte" : "Account security"}
            </p>
            <h1 className="mt-2 font-display text-2xl font-bold text-obsidian-900 sm:text-3xl">
              {isFr ? "Nouveau mot de passe" : "New password"}
            </h1>
            <p className="mt-2 text-sm text-obsidian-700/70">
              {isFr
                ? "Choisissez un nouveau mot de passe sécurisé pour accéder à votre espace client."
                : "Choose a new secure password to access your account."}
            </p>

            {authError && (
              <div className="mt-4">
                <FeedbackBanner feedback={{ type: "err", text: authError }} />
              </div>
            )}

            <form onSubmit={handlePasswordUpdate} className="mt-5 space-y-4">
              <div>
                <label htmlFor="new-password" className="text-xs font-bold text-zinc-800">
                  {isFr ? "Nouveau mot de passe *" : "New password *"}
                </label>
                <input
                  id="new-password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  type={showPassword ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="input-field mt-1"
                />
              </div>
              <div>
                <label
                  htmlFor="confirm-new-password"
                  className="text-xs font-bold text-zinc-800"
                >
                  {isFr ? "Confirmer le mot de passe *" : "Confirm password *"}
                </label>
                <input
                  id="confirm-new-password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  type={showPassword ? "text" : "password"}
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  className="input-field mt-1"
                />
              </div>
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="text-[11px] font-semibold text-zinc-500 hover:text-zinc-900"
              >
                {showPassword
                  ? isFr
                    ? "Masquer les mots de passe"
                    : "Hide passwords"
                  : isFr
                  ? "Afficher les mots de passe"
                  : "Show passwords"}
              </button>
              <button
                type="submit"
                disabled={recoverySubmitting}
                className="btn-primary w-full py-3 uppercase tracking-wider disabled:opacity-60"
              >
                {recoverySubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {isFr
                  ? "Enregistrer le nouveau mot de passe"
                  : "Save new password"}
              </button>
              <button
                type="button"
                onClick={logout}
                className="w-full text-center text-xs font-semibold text-zinc-500 hover:text-zinc-900"
              >
                {isFr
                  ? "Annuler et revenir à la connexion"
                  : "Cancel and back to sign in"}
              </button>
            </form>
          </div>
        </AuthShell>
      )}

      {/* Logged in customer area */}
      {currentUser && !passwordRecovery && !authLoading && (
        <>
          {authSuccess && (
            <div className="mb-4">
              <FeedbackBanner feedback={{ type: "ok", text: authSuccess }} />
            </div>
          )}

          {/* Hero header */}
          <div className="relative overflow-hidden rounded-3xl bg-obsidian-900 px-6 py-8 text-white sm:px-10 sm:py-10">
            <div
              aria-hidden
              className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-copper-500/25 blur-3xl"
            />
            <div
              aria-hidden
              className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-emeraldBrand-500/15 blur-3xl"
            />
            <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex items-center gap-4">
                <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-copper-400/30 bg-copper-500/15 font-display text-2xl font-bold text-copper-200">
                  {(currentUser.fullName || "Z").charAt(0).toUpperCase()}
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-white/45">
                    {isFr ? "Espace client" : "Customer area"}
                  </p>
                  <h1 className="truncate font-display text-2xl font-bold sm:text-3xl">
                    {currentUser.fullName}
                  </h1>
                  <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-white/55">
                    <span>{currentUser.email}</span>
                    {memberSince && (
                      <>
                        <span className="text-white/25">•</span>
                        <span>
                          {isFr ? "Membre depuis" : "Member since"} {memberSince}
                        </span>
                      </>
                    )}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href="/catalogue"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-white/10"
                >
                  {isFr ? "Continuer mes achats" : "Continue shopping"}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                {(currentUser.role === "admin" ||
                  currentUser.role === "catalog_manager" ||
                  currentUser.role === "content_manager") && (
                  <Link
                    href="/zsadmin"
                    className="inline-flex items-center gap-2 rounded-xl border border-copper-400/30 bg-copper-500/15 px-4 py-2.5 text-xs font-semibold text-copper-100 transition hover:bg-copper-500/25"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                    {isFr ? "Back-office" : "Back-office"}
                  </Link>
                )}
                <button
                  type="button"
                  onClick={logout}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-white/10"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  {isFr ? "Se déconnecter" : "Sign out"}
                </button>
              </div>
            </div>
          </div>

          {/* KPI cards */}
          <div className="mt-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
            {[
              {
                icon: Package,
                label: isFr ? "Commandes" : "Orders",
                value: String(orders.length),
                sub: isFr ? "Historique complet" : "Full history",
                color: "bg-obsidian-900/5 text-obsidian-900",
              },
              {
                icon: Save,
                label: isFr ? "Total dépensé" : "Total spent",
                value: formatPrice(totalSpentCents, locale),
                sub: isFr ? "Hors annulées / remboursées" : "Excl. cancelled / refunded",
                color: "bg-emeraldBrand-100 text-emeraldBrand-800",
              },
              {
                icon: ArrowRight,
                label: isFr ? "En cours" : "In progress",
                value: String(activeOrdersCount),
                sub: isFr ? "Commandes à suivre" : "Orders to track",
                color: "bg-copper-100 text-copper-700",
              },
              {
                icon: Heart,
                label: isFr ? "Favoris" : "Favorites",
                value: String(favoriteProducts.length),
                sub: isFr ? "Pièces enregistrées" : "Saved pieces",
                color: "bg-red-50 text-red-600",
              },
            ].map((stat) => {
              const Icon = stat.icon;
              return (
                <div
                  key={stat.label}
                  className="rounded-2xl border border-sand-200 bg-white p-4 sm:p-5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-[11px] font-semibold uppercase tracking-wider text-obsidian-700/55">
                      {stat.label}
                    </p>
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${stat.color}`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                  </div>
                  <p className="mt-3 font-display text-xl font-bold text-obsidian-900 sm:text-2xl">
                    {stat.value}
                  </p>
                  <p className="mt-1 truncate text-[11px] text-obsidian-700/55">
                    {stat.sub}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Main layout */}
          <div className="mt-8 grid gap-6 lg:grid-cols-[250px_minmax(0,1fr)]">
            <aside className="min-w-0">
              <nav className="flex gap-1.5 overflow-x-auto rounded-2xl border border-sand-200 bg-white p-2 lg:sticky lg:top-24 lg:flex-col">
                {tabs.map((tab) => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => selectTab(tab.id)}
                      className={`flex shrink-0 items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-xs font-semibold transition ${
                        isActive
                          ? "bg-obsidian-900 text-white"
                          : "text-obsidian-700 hover:bg-sand-50"
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon
                          className={`h-4 w-4 shrink-0 ${
                            isActive ? "text-copper-300" : "text-obsidian-700/55"
                          }`}
                        />
                        {tab.label}
                      </span>
                      {typeof tab.count === "number" && tab.count > 0 && (
                        <span
                          className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                            isActive
                              ? "bg-white/15 text-white"
                              : "bg-sand-100 text-obsidian-700"
                          }`}
                        >
                          {tab.count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>

              <div className="mt-4 hidden rounded-2xl border border-sand-200 bg-sand-50/70 p-4 text-xs lg:block">
                <p className="font-semibold text-obsidian-900">
                  {isFr ? "Besoin d'aide ?" : "Need help?"}
                </p>
                <p className="mt-1 leading-relaxed text-obsidian-700/70">
                  {isFr
                    ? "Notre service après-vente vous répond sous 24 h ouvrées."
                    : "Our support team replies within 24 business hours."}
                </p>
                <Link
                  href="/sav"
                  className="mt-3 inline-flex items-center gap-1.5 font-semibold text-copper-700 hover:underline"
                >
                  {isFr ? "Contacter le SAV" : "Contact support"}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </aside>

            <section className="min-w-0">
              {/* Overview */}
              {activeTab === "overview" && (
                <div className="space-y-6">
                  <div className="grid gap-6 xl:grid-cols-2">
                    <div className="card-surface p-5 sm:p-6">
                      <div className="flex items-center justify-between gap-3">
                        <h2 className="flex items-center gap-2 font-display text-lg font-bold text-obsidian-900">
                          <Package className="h-4 w-4 text-copper-600" />
                          {isFr ? "Dernière commande" : "Latest order"}
                        </h2>
                        {orders.length > 0 && (
                          <button
                            type="button"
                            onClick={() => selectTab("orders")}
                            className="text-[11px] font-semibold text-copper-700 hover:underline"
                          >
                            {isFr ? "Tout voir" : "View all"}
                          </button>
                        )}
                      </div>
                      <div className="mt-4">
                        {loadingOrders ? (
                          <div className="flex items-center gap-2 py-8 text-xs text-obsidian-700/60">
                            <Loader2 className="h-4 w-4 animate-spin" />
                            {isFr ? "Chargement..." : "Loading..."}
                          </div>
                        ) : latestOrder ? (
                          renderOrderCard(latestOrder, true)
                        ) : (
                          <div className="rounded-xl border border-dashed border-sand-200 bg-sand-50/60 p-6 text-center">
                            <p className="text-xs text-obsidian-700/70">
                              {isFr
                                ? "Aucune commande pour le moment."
                                : "No order yet."}
                            </p>
                            <Link
                              href="/catalogue"
                              className="btn-primary mt-4 text-xs"
                            >
                              {isFr ? "Découvrir le vestiaire" : "Explore the collection"}
                            </Link>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="card-surface p-5 sm:p-6">
                      <div className="flex items-center justify-between gap-3">
                        <h2 className="flex items-center gap-2 font-display text-lg font-bold text-obsidian-900">
                          <User className="h-4 w-4 text-copper-600" />
                          {isFr ? "Mon profil" : "My profile"}
                        </h2>
                        <button
                          type="button"
                          onClick={() => selectTab("profile")}
                          className="text-[11px] font-semibold text-copper-700 hover:underline"
                        >
                          {isFr ? "Modifier" : "Edit"}
                        </button>
                      </div>
                      <div className="mt-4 space-y-3 text-xs">
                        <div className="flex items-center gap-2.5 rounded-xl bg-sand-50/70 p-3">
                          <Mail className="h-4 w-4 shrink-0 text-obsidian-700/50" />
                          <span className="truncate font-medium text-obsidian-900">
                            {currentUser.email}
                          </span>
                        </div>
                        <div className="flex items-center gap-2.5 rounded-xl bg-sand-50/70 p-3">
                          <Phone className="h-4 w-4 shrink-0 text-obsidian-700/50" />
                          <span className="font-medium text-obsidian-900">
                            {currentUser.phone ||
                              (isFr ? "Téléphone non renseigné" : "No phone number")}
                          </span>
                        </div>
                        <div className="flex items-start gap-2.5 rounded-xl bg-sand-50/70 p-3">
                          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-obsidian-700/50" />
                          <span className="font-medium text-obsidian-900">
                            {currentUser.addresses.length > 0
                              ? `${currentUser.addresses.length} ${
                                  isFr ? "adresse(s) enregistrée(s)" : "saved address(es)"
                                }`
                              : isFr
                              ? "Aucune adresse enregistrée"
                              : "No saved address"}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="card-surface p-5 sm:p-6">
                    <div className="flex items-center justify-between gap-3">
                      <h2 className="flex items-center gap-2 font-display text-lg font-bold text-obsidian-900">
                        <Package className="h-4 w-4 text-copper-600" />
                        {isFr ? "Commandes récentes" : "Recent orders"}
                      </h2>
                      {orders.length > 0 && (
                        <button
                          type="button"
                          onClick={() => selectTab("orders")}
                          className="text-[11px] font-semibold text-copper-700 hover:underline"
                        >
                          {isFr ? "Voir l'historique" : "View history"}
                        </button>
                      )}
                    </div>
                    <div className="mt-4 space-y-3">
                      {loadingOrders ? (
                        <div className="flex items-center gap-2 py-6 text-xs text-obsidian-700/60">
                          <Loader2 className="h-4 w-4 animate-spin" />
                          {isFr ? "Chargement des commandes..." : "Loading orders..."}
                        </div>
                      ) : orders.length > 0 ? (
                        orders.slice(0, 3).map((ord) => renderOrderCard(ord, true))
                      ) : (
                        <p className="rounded-xl bg-sand-50/60 p-5 text-center text-xs text-obsidian-700/65">
                          {isFr
                            ? "Vos prochaines commandes apparaîtront ici, même dans plusieurs années."
                            : "Your upcoming orders will appear here, even years from now."}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Orders */}
              {activeTab === "orders" && (
                <div className="card-surface p-5 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="flex items-center gap-2 font-display text-xl font-bold text-obsidian-900">
                        <Package className="h-5 w-5 text-copper-600" />
                        {isFr ? "Mes commandes" : "My orders"}
                      </h2>
                      <p className="mt-1 text-xs text-obsidian-700/60">
                        {isFr
                          ? "Toutes vos commandes sont conservées et accessibles à vie."
                          : "All your orders are kept and accessible forever."}
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 space-y-4">
                    {loadingOrders ? (
                      <div className="flex items-center justify-center gap-2 py-12 text-sm text-obsidian-700/65">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        {isFr ? "Chargement de vos commandes..." : "Loading your orders..."}
                      </div>
                    ) : orders.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-sand-200 bg-sand-50/60 p-10 text-center">
                        <Package className="mx-auto h-8 w-8 text-obsidian-700/35" />
                        <p className="mt-3 text-sm font-semibold text-obsidian-900">
                          {isFr
                            ? "Aucune commande associée à ce compte"
                            : "No orders linked to this account"}
                        </p>
                        <p className="mx-auto mt-1 max-w-sm text-xs text-obsidian-700/60">
                          {isFr
                            ? "Les commandes passées avec votre adresse e-mail apparaîtront automatiquement ici."
                            : "Orders placed with your email address will automatically appear here."}
                        </p>
                        <Link href="/catalogue" className="btn-primary mt-5 text-xs">
                          {isFr ? "Explorer le catalogue" : "Browse catalog"}
                        </Link>
                      </div>
                    ) : (
                      orders.map((ord) => renderOrderCard(ord))
                    )}
                  </div>
                </div>
              )}

              {/* Addresses */}
              {activeTab === "addresses" && (
                <div className="card-surface p-5 sm:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="flex items-center gap-2 font-display text-xl font-bold text-obsidian-900">
                        <MapPin className="h-5 w-5 text-copper-600" />
                        {isFr ? "Mes adresses" : "My addresses"}
                      </h2>
                      <p className="mt-1 text-xs text-obsidian-700/60">
                        {isFr
                          ? "Enregistrez vos adresses de livraison pour commander plus vite."
                          : "Save your delivery addresses for faster checkout."}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setShowAddressForm((v) => !v);
                        setAddressForm({
                          ...EMPTY_ADDRESS,
                          fullName: currentUser.fullName,
                        });
                        setAddressFeedback(null);
                      }}
                      className="btn-primary text-xs"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      {isFr ? "Ajouter une adresse" : "Add address"}
                    </button>
                  </div>

                  {addressFeedback && (
                    <div className="mt-4">
                      <FeedbackBanner feedback={addressFeedback} />
                    </div>
                  )}

                  {showAddressForm && (
                    <form
                      onSubmit={handleAddAddress}
                      className="mt-5 space-y-4 rounded-2xl border border-sand-200 bg-sand-50/60 p-4"
                    >
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <label className="text-xs font-bold text-zinc-800">
                            {isFr ? "Nom complet *" : "Full name *"}
                          </label>
                          <input
                            required
                            value={addressForm.fullName}
                            onChange={(e) =>
                              setAddressForm((f) => ({ ...f, fullName: e.target.value }))
                            }
                            className="input-field mt-1"
                          />
                        </div>
                        <div>
                          <label className="text-xs font-bold text-zinc-800">
                            {isFr
                              ? "Complément d'adresse (optionnel)"
                              : "Address line 2 (optional)"}
                          </label>
                          <input
                            value={addressForm.line2}
                            onChange={(e) =>
                              setAddressForm((f) => ({ ...f, line2: e.target.value }))
                            }
                            className="input-field mt-1"
                            placeholder={isFr ? "Bâtiment, étage, boîte…" : "Building, floor, suite…"}
                          />
                        </div>
                      </div>
                      <div>
                        <label className="text-xs font-bold text-zinc-800">
                          {isFr ? "Adresse *" : "Address *"}
                        </label>
                        <input
                          required
                          value={addressForm.line1}
                          onChange={(e) =>
                            setAddressForm((f) => ({ ...f, line1: e.target.value }))
                          }
                          className="input-field mt-1"
                          placeholder={isFr ? "Numéro et rue" : "Street address"}
                        />
                      </div>
                      <div className="grid gap-4 sm:grid-cols-3">
                        <div>
                          <label className="text-xs font-bold text-zinc-800">
                            {isFr ? "Code postal *" : "Postal code *"}
                          </label>
                          <input
                            required
                            value={addressForm.postalCode}
                            onChange={(e) =>
                              setAddressForm((f) => ({
                                ...f,
                                postalCode: e.target.value,
                              }))
                            }
                            className="input-field mt-1"
                          />
                        </div>
                        <div>
                          <label className="text-xs font-bold text-zinc-800">
                            {isFr ? "Ville *" : "City *"}
                          </label>
                          <input
                            required
                            value={addressForm.city}
                            onChange={(e) =>
                              setAddressForm((f) => ({ ...f, city: e.target.value }))
                            }
                            className="input-field mt-1"
                          />
                        </div>
                        <div>
                          <label className="text-xs font-bold text-zinc-800">
                            {isFr ? "Pays *" : "Country *"}
                          </label>
                          <input
                            required
                            value={addressForm.country}
                            onChange={(e) =>
                              setAddressForm((f) => ({ ...f, country: e.target.value }))
                            }
                            className="input-field mt-1"
                          />
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="submit"
                          disabled={addressSaving}
                          className="btn-primary text-xs disabled:opacity-60"
                        >
                          {addressSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                          {isFr ? "Enregistrer l'adresse" : "Save address"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowAddressForm(false)}
                          className="btn-secondary text-xs"
                        >
                          {isFr ? "Annuler" : "Cancel"}
                        </button>
                      </div>
                    </form>
                  )}

                  <div className="mt-5 space-y-3">
                    {currentUser.addresses.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-sand-200 bg-sand-50/60 p-8 text-center">
                        <MapPin className="mx-auto h-7 w-7 text-obsidian-700/35" />
                        <p className="mt-2 text-sm font-semibold text-obsidian-900">
                          {isFr ? "Aucune adresse enregistrée" : "No saved address"}
                        </p>
                        <p className="mt-1 text-xs text-obsidian-700/60">
                          {isFr
                            ? "Ajoutez votre adresse de livraison pour la retrouver à chaque commande."
                            : "Add your delivery address to reuse it at checkout."}
                        </p>
                      </div>
                    ) : (
                      currentUser.addresses.map((addr, index) => (
                        <div
                          key={`${addr.line1}-${index}`}
                          className="flex items-start justify-between gap-4 rounded-2xl border border-sand-200 bg-white p-4"
                        >
                          <div className="min-w-0 text-xs">
                            <p className="font-bold text-obsidian-900">{addr.fullName}</p>
                            <p className="mt-1 leading-relaxed text-obsidian-700">
                              {addr.line1}
                              {addr.line2 ? `, ${addr.line2}` : ""}
                              <br />
                              {addr.postalCode} {addr.city}, {addr.country}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveAddress(index)}
                            disabled={addressSaving}
                            title={isFr ? "Supprimer cette adresse" : "Remove this address"}
                            aria-label={isFr ? "Supprimer cette adresse" : "Remove this address"}
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-sand-200 text-obsidian-700/60 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* Favorites */}
              {activeTab === "favorites" && (
                <div>
                  <div className="card-surface p-5 sm:p-6">
                    <h2 className="flex items-center gap-2 font-display text-xl font-bold text-obsidian-900">
                      <Heart className="h-5 w-5 text-copper-600" />
                      {isFr ? "Mes favoris" : "My favorites"} ({favoriteProducts.length})
                    </h2>
                    {favoriteProducts.length === 0 ? (
                      <div className="mt-4 rounded-2xl border border-dashed border-sand-200 bg-sand-50/60 p-8 text-center">
                        <Heart className="mx-auto h-7 w-7 text-obsidian-700/35" />
                        <p className="mt-2 text-sm font-semibold text-obsidian-900">
                          {isFr
                            ? "Vous n'avez pas encore de favoris"
                            : "No favorites yet"}
                        </p>
                        <p className="mx-auto mt-1 max-w-sm text-xs text-obsidian-700/60">
                          {isFr
                            ? "Cliquez sur le cœur d'une pièce pour la retrouver ici, sur tous vos appareils."
                            : "Tap the heart on any piece to find it here across all your devices."}
                        </p>
                        <Link href="/catalogue" className="btn-primary mt-5 text-xs">
                          {isFr ? "Parcourir le catalogue" : "Browse catalog"}
                        </Link>
                      </div>
                    ) : (
                      <p className="mt-1 text-xs text-obsidian-700/60">
                        {isFr
                          ? "Retrouvez vos coups de cœur et ajoutez-les au panier en un clic."
                          : "Find your favorite pieces and add them to cart in one click."}
                      </p>
                    )}
                  </div>
                  {favoriteProducts.length > 0 && (
                    <div className="mt-6 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                      {favoriteProducts.map((p) => (
                        <ProductCard key={p.id} product={p} />
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Profile & security */}
              {activeTab === "profile" && (
                <div className="space-y-6">
                  <form
                    onSubmit={handleProfileSave}
                    className="card-surface p-5 sm:p-6"
                  >
                    <h2 className="flex items-center gap-2 font-display text-xl font-bold text-obsidian-900">
                      <User className="h-5 w-5 text-copper-600" />
                      {isFr ? "Informations personnelles" : "Personal information"}
                    </h2>
                    <p className="mt-1 text-xs text-obsidian-700/60">
                      {isFr
                        ? "Ces informations sont utilisées pour vos commandes et vos reçus."
                        : "These details are used for your orders and receipts."}
                    </p>

                    {profileFeedback && (
                      <div className="mt-4">
                        <FeedbackBanner feedback={profileFeedback} />
                      </div>
                    )}

                    <div className="mt-5 grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="text-xs font-bold text-zinc-800">
                          {isFr ? "Nom complet *" : "Full name *"}
                        </label>
                        <input
                          required
                          minLength={2}
                          value={profileName}
                          onChange={(e) => setProfileName(e.target.value)}
                          className="input-field mt-1"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold text-zinc-800">
                          {isFr ? "Téléphone" : "Phone"}
                        </label>
                        <input
                          type="tel"
                          value={profilePhone}
                          onChange={(e) => setProfilePhone(e.target.value)}
                          className="input-field mt-1"
                          placeholder="+33 6 12 34 56 78"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="text-xs font-bold text-zinc-800">
                          E-mail
                        </label>
                        <input
                          disabled
                          value={currentUser.email}
                          className="input-field mt-1 cursor-not-allowed bg-sand-50/70 opacity-80"
                        />
                        <p className="mt-1 text-[11px] text-obsidian-700/55">
                          {isFr
                            ? "L'adresse e-mail sert d'identifiant de connexion et ne peut pas être modifiée ici."
                            : "Your email is your login identifier and cannot be changed here."}
                        </p>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={profileSaving}
                      className="btn-primary mt-5 text-xs disabled:opacity-60"
                    >
                      {profileSaving ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Save className="h-3.5 w-3.5" />
                      )}
                      {isFr ? "Enregistrer mes informations" : "Save my details"}
                    </button>
                  </form>

                  <form
                    onSubmit={handleSecurityPasswordChange}
                    className="card-surface p-5 sm:p-6"
                  >
                    <h2 className="flex items-center gap-2 font-display text-xl font-bold text-obsidian-900">
                      <Lock className="h-5 w-5 text-copper-600" />
                      {isFr ? "Sécurité du compte" : "Account security"}
                    </h2>
                    <p className="mt-1 text-xs text-obsidian-700/60">
                      {isFr
                        ? "Modifiez votre mot de passe régulièrement pour protéger votre compte."
                        : "Update your password regularly to keep your account secure."}
                    </p>

                    {securityFeedback && (
                      <div className="mt-4">
                        <FeedbackBanner feedback={securityFeedback} />
                      </div>
                    )}

                    <div className="mt-5 grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="text-xs font-bold text-zinc-800">
                          {isFr ? "Nouveau mot de passe *" : "New password *"}
                        </label>
                        <input
                          required
                          minLength={6}
                          type="password"
                          autoComplete="new-password"
                          value={securityNewPassword}
                          onChange={(e) => setSecurityNewPassword(e.target.value)}
                          className="input-field mt-1"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold text-zinc-800">
                          {isFr ? "Confirmer le mot de passe *" : "Confirm password *"}
                        </label>
                        <input
                          required
                          minLength={6}
                          type="password"
                          autoComplete="new-password"
                          value={securityConfirmPassword}
                          onChange={(e) => setSecurityConfirmPassword(e.target.value)}
                          className="input-field mt-1"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={securitySaving}
                      className="btn-primary mt-5 text-xs disabled:opacity-60"
                    >
                      {securitySaving ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Lock className="h-3.5 w-3.5" />
                      )}
                      {isFr ? "Changer mon mot de passe" : "Change my password"}
                    </button>
                  </form>
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
