"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Image as ImageIcon,
  Loader2,
  Mail,
  Plus,
  Save,
  Settings,
  Tag,
  Trash2,
  Truck,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { centsToFcfa, fcfaToCents, formatPrice } from "@/lib/format";
import { DEFAULT_STORE_SETTINGS } from "@/lib/seed-data";
import {
  MAX_PROMO_DISCOUNT_PERCENT,
  MIN_PROMO_DISCOUNT_PERCENT,
  clampPromoDiscountPercent,
} from "@/lib/promo-codes";
import { ImageUploadField } from "@/components/admin/ImageUploadField";
import { ProductCategory, StoreSettings } from "@/types/store";

type SettingsTab = "livraison" | "promo" | "general" | "categories" | "paiement";

type EmailConfigInfo = {
  configured: boolean;
  from: string;
  usingTestSender: boolean;
  missing: string[];
  adminRecipients: string[];
  siteUrl: string;
};

const CATEGORY_IMAGE_CARDS: Array<{
  id: ProductCategory;
  label: string;
  fallback: string;
}> = [
  {
    id: "classique",
    label: "Tee-shirts Classiques",
    fallback: "/images/tee-lusaka-black.jpg",
  },
  {
    id: "oversize",
    label: "Oversize Heavy 260g",
    fallback: "/images/tee-kafue-emerald.jpg",
  },
  {
    id: "polo",
    label: "Polos Atelier",
    fallback: "/images/polo-atelier-navy.jpg",
  },
  {
    id: "capsule",
    label: "Éditions Capsule",
    fallback: "/images/tee-copper-classic.jpg",
  },
];

export function AdminSettings() {
  const { refreshCatalog } = useStore();
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeSection, setActiveSection] = useState<SettingsTab>("livraison");
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [newPromoCode, setNewPromoCode] = useState("");
  const [newPromoPct, setNewPromoPct] = useState("10");
  const [emailConfig, setEmailConfig] = useState<EmailConfigInfo | null>(null);
  const [testingEmail, setTestingEmail] = useState(false);
  const [emailTestResult, setEmailTestResult] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const fetchSettings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin", { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        if (json.settings) {
          setSettings({ ...DEFAULT_STORE_SETTINGS, ...json.settings });
        }
        if (json.emailConfig) {
          setEmailConfig(json.emailConfig);
        }
      }
    } catch {
      // Ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  const persistSettings = async (next: StoreSettings, successLabel = "Paramètres enregistrés.") => {
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_settings",
          ...next,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({
          type: "err",
          text: json.error || "Impossible d'enregistrer les paramètres.",
        });
        return false;
      }
      if (json.settings) {
        setSettings({ ...DEFAULT_STORE_SETTINGS, ...json.settings });
      }
      await refreshCatalog();
      setFeedback({ type: "ok", text: successLabel });
      return true;
    } catch {
      setFeedback({ type: "err", text: "Erreur réseau." });
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleSaveForm = async (e: React.FormEvent) => {
    e.preventDefault();
    await persistSettings(settings);
  };

  const handleAddPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = newPromoCode.trim().toUpperCase().replace(/\s+/g, "");
    const parsedPct = Number(newPromoPct);
    if (
      code.length < 2 ||
      !Number.isFinite(parsedPct) ||
      parsedPct < MIN_PROMO_DISCOUNT_PERCENT ||
      parsedPct > MAX_PROMO_DISCOUNT_PERCENT
    ) {
      setFeedback({
        type: "err",
        text: `Saisissez un code (2 car. min.) et un pourcentage entre ${MIN_PROMO_DISCOUNT_PERCENT} et ${MAX_PROMO_DISCOUNT_PERCENT} %.`,
      });
      return;
    }
    const pct = clampPromoDiscountPercent(parsedPct);
    if (settings.promoCodes.some((p) => p.code.toUpperCase() === code)) {
      setFeedback({ type: "err", text: `Le code ${code} existe déjà.` });
      return;
    }
    const next: StoreSettings = {
      ...settings,
      promoCodes: [...settings.promoCodes, { code, discountPercent: pct, active: true }],
    };
    const ok = await persistSettings(next, `Code promo ${code} (-${pct}%) ajouté.`);
    if (ok) {
      setNewPromoCode("");
      setNewPromoPct("10");
    }
  };

  const handleSendTestEmail = async () => {
    setTestingEmail(true);
    setEmailTestResult(null);
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "send_test_email" }),
      });
      const json = await res.json().catch(() => ({}));
      if (json.emailConfig) setEmailConfig(json.emailConfig);
      if (res.ok && json.ok) {
        setEmailTestResult({
          type: "ok",
          text: `E-mail de test envoyé à ${(json.recipients || []).join(", ")}. Vérifiez les boîtes de réception et les spams.`,
        });
      } else {
        const detail =
          Array.isArray(json.errors) && json.errors.length > 0
            ? json.errors.join(" | ")
            : json.error || "Échec de l'envoi de l'e-mail de test.";
        setEmailTestResult({ type: "err", text: detail });
      }
    } catch {
      setEmailTestResult({ type: "err", text: "Erreur réseau lors du test e-mail." });
    } finally {
      setTestingEmail(false);
    }
  };

  const handleTogglePromo = async (code: string) => {
    const next: StoreSettings = {
      ...settings,
      promoCodes: settings.promoCodes.map((p) =>
        p.code === code ? { ...p, active: !p.active } : p
      ),
    };
    await persistSettings(next, `Statut du code ${code} mis à jour.`);
  };

  const handleCategoryImageChange = async (category: ProductCategory, url: string) => {
    const fallback =
      CATEGORY_IMAGE_CARDS.find((c) => c.id === category)?.fallback ||
      DEFAULT_STORE_SETTINGS.categoryImages?.[category] ||
      "";
    const nextCategoryImages = {
      ...DEFAULT_STORE_SETTINGS.categoryImages,
      ...settings.categoryImages,
      [category]: url || fallback,
    };
    const nextSettings: StoreSettings = {
      ...settings,
      categoryImages: nextCategoryImages,
    };
    setSettings(nextSettings);
    await persistSettings(
      nextSettings,
      url
        ? `Image de la catégorie « ${CATEGORY_IMAGE_CARDS.find((c) => c.id === category)?.label} » mise à jour.`
        : "Image de catégorie réinitialisée par défaut."
    );
  };

  const handleDeletePromo = async (code: string) => {
    const next: StoreSettings = {
      ...settings,
      promoCodes: settings.promoCodes.filter((p) => p.code !== code),
    };
    await persistSettings(next, `Code promo ${code} supprimé.`);
  };

  if (loading) {
    return (
      <div className="font-admin flex items-center justify-center py-20 text-sm text-zinc-500">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        Chargement des paramètres…
      </div>
    );
  }

  const tabs: Array<{ id: SettingsTab; label: string; icon: React.ElementType }> = [
    { id: "livraison", label: "Livraison & Tarifs", icon: Truck },
    { id: "promo", label: `Codes promo (${settings.promoCodes.length})`, icon: Tag },
    { id: "general", label: "Général & Vitrine", icon: Settings },
    { id: "categories", label: "Images catégories", icon: ImageIcon },
    { id: "paiement", label: "Virement bancaire", icon: Building2 },
  ];

  return (
    <div className="font-admin space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-xl font-bold text-zinc-950">
          Paramètres Boutique
        </h2>
      </div>

      {/* Navigation par onglets */}
      <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeSection === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveSection(tab.id);
                setFeedback(null);
              }}
              className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                active
                  ? "bg-zinc-950 text-white"
                  : "border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {feedback && (
        <div
          className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-semibold ${
            feedback.type === "ok"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {feedback.type === "ok" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* 1. LIVRAISON & TARIFS */}
      {activeSection === "livraison" && (
        <div className="rounded-xl border border-zinc-200/90 bg-white p-5 sm:p-6">
          <div className="mb-5 rounded-xl border border-zinc-100 bg-zinc-50 px-4 py-3 text-xs text-zinc-700">
            Règle active :{" "}
            <strong className="text-zinc-950">
              Livraison offerte dès {formatPrice(settings.freeShippingThresholdCents, "fr")}
            </strong>
            , sinon{" "}
            <strong className="text-zinc-950">
              {formatPrice(settings.standardShippingCents, "fr")}
            </strong>{" "}
            (flocage : +{formatPrice(settings.flocageFeeCents, "fr")}, écusson : +
            {formatPrice(settings.badgeFeeCents, "fr")}).
          </div>

          <form onSubmit={handleSaveForm} className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-zinc-800">
                Seuil livraison offerte (FCFA)
              </label>
              <input
                type="number"
                min={0}
                step="500"
                value={centsToFcfa(settings.freeShippingThresholdCents)}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    freeShippingThresholdCents: Math.max(
                      0,
                      fcfaToCents(Number(e.target.value || 0))
                    ),
                  })
                }
                className="input-field"
              />
              <p className="mt-1 text-[11px] text-zinc-400">
                Mettez 0 pour offrir la livraison sur toutes les commandes.
              </p>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-zinc-800">
                Frais de livraison standard (FCFA)
              </label>
              <input
                type="number"
                min={0}
                step="100"
                value={centsToFcfa(settings.standardShippingCents)}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    standardShippingCents: Math.max(
                      0,
                      fcfaToCents(Number(e.target.value || 0))
                    ),
                  })
                }
                className="input-field"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-zinc-800">
                Supplément flocage dos (FCFA)
              </label>
              <input
                type="number"
                min={0}
                step="100"
                value={centsToFcfa(settings.flocageFeeCents)}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    flocageFeeCents: Math.max(0, fcfaToCents(Number(e.target.value || 0))),
                  })
                }
                className="input-field"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-zinc-800">
                Supplément écusson brodé (FCFA)
              </label>
              <input
                type="number"
                min={0}
                step="100"
                value={centsToFcfa(settings.badgeFeeCents)}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    badgeFeeCents: Math.max(0, fcfaToCents(Number(e.target.value || 0))),
                  })
                }
                className="input-field"
              />
            </div>

            <div className="sm:col-span-2 pt-2">
              <button
                type="submit"
                disabled={saving}
                className="btn-primary py-2.5 text-xs uppercase tracking-wider"
              >
                {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                Enregistrer les tarifs livraison
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 2. CODES PROMO & RELANCE PANIER */}
      {activeSection === "promo" && (
        <div className="space-y-5">
          <div className="rounded-xl border border-zinc-200/90 bg-white p-5 sm:p-6 space-y-5">
            <div>
              <h3 className="text-sm font-bold text-zinc-950">Créer un code promo</h3>
              <p className="mt-0.5 text-xs text-zinc-500">
                Applicable immédiatement dans le panier et au checkout.
              </p>
            </div>

            <form onSubmit={handleAddPromo} className="flex flex-col gap-3 sm:flex-row">
              <input
                type="text"
                value={newPromoCode}
                onChange={(e) => setNewPromoCode(e.target.value.toUpperCase())}
                placeholder="Code (ex: VIP20)"
                className="input-field flex-1 uppercase"
              />
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={MIN_PROMO_DISCOUNT_PERCENT}
                  max={MAX_PROMO_DISCOUNT_PERCENT}
                  step={1}
                  value={newPromoPct}
                  onChange={(e) => setNewPromoPct(e.target.value)}
                  className="input-field w-24"
                  aria-label="Pourcentage de réduction"
                />
                <span className="text-sm font-bold text-zinc-600">%</span>
              </div>
              <button
                type="submit"
                disabled={saving}
                className="btn-primary px-5 py-2.5 text-xs uppercase tracking-wider"
              >
                <Plus className="h-3.5 w-3.5" />
                Ajouter
              </button>
            </form>

            <div className="overflow-x-auto rounded-xl border border-zinc-200">
              <table className="w-full min-w-[520px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-zinc-200 bg-zinc-50">
                    <th className="px-4 py-3 text-[10px] font-bold uppercase text-zinc-500">Code</th>
                    <th className="px-4 py-3 text-[10px] font-bold uppercase text-zinc-500">Réduction</th>
                    <th className="px-4 py-3 text-[10px] font-bold uppercase text-zinc-500">Statut</th>
                    <th className="px-4 py-3 text-right text-[10px] font-bold uppercase text-zinc-500">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {settings.promoCodes.map((p) => (
                    <tr key={p.code}>
                      <td className="px-4 py-3 font-mono font-bold text-zinc-950">{p.code}</td>
                      <td className="px-4 py-3 font-semibold text-zinc-700">-{p.discountPercent}%</td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => handleTogglePromo(p.code)}
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold transition ${
                            p.active
                              ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                              : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200"
                          }`}
                        >
                          {p.active ? "Actif" : "Désactivé"}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => handleDeletePromo(p.code)}
                          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-red-600 transition hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Supprimer
                        </button>
                      </td>
                    </tr>
                  ))}
                  {settings.promoCodes.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-4 py-8 text-center text-xs text-zinc-500">
                        Aucun code promo configuré.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Relance panier abandonné */}
          <form
            onSubmit={handleSaveForm}
            className="rounded-xl border border-zinc-200/90 bg-white p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-zinc-950">Relance panier abandonné</h3>
                <p className="text-xs text-zinc-500">
                  Propose automatiquement un code promo aux visiteurs ayant un panier en attente.
                </p>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-zinc-800">
                <input
                  type="checkbox"
                  checked={settings.retargetingEnabled}
                  onChange={(e) =>
                    setSettings({ ...settings, retargetingEnabled: e.target.checked })
                  }
                  className="h-4 w-4 accent-zinc-950"
                />
                Activée
              </label>
            </div>

            <div className="max-w-xs">
              <label className="mb-1 block text-xs font-bold text-zinc-800">
                Code promo proposé en relance
              </label>
              <input
                type="text"
                value={settings.retargetingPromoCode}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    retargetingPromoCode: e.target.value.toUpperCase(),
                  })
                }
                className="input-field uppercase"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="btn-primary py-2.5 text-xs uppercase tracking-wider"
            >
              {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
              Enregistrer
            </button>
          </form>
        </div>
      )}

      {/* 3. GÉNÉRAL & VITRINE */}
      {activeSection === "general" && (
        <div className="rounded-xl border border-zinc-200/90 bg-white p-5 sm:p-6">
          <form onSubmit={handleSaveForm} className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-zinc-800">
                Nom de la boutique
              </label>
              <input
                required
                value={settings.storeName}
                onChange={(e) => setSettings({ ...settings, storeName: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-zinc-800">
                E-mail support & alertes commandes
              </label>
              <input
                required
                type="email"
                value={settings.supportEmail}
                onChange={(e) => setSettings({ ...settings, supportEmail: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-zinc-800">
                Bandeau d&apos;annonce (FR)
              </label>
              <input
                required
                value={settings.announcementFr}
                onChange={(e) => setSettings({ ...settings, announcementFr: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-zinc-800">
                Bandeau d&apos;annonce (EN)
              </label>
              <input
                required
                value={settings.announcementEn}
                onChange={(e) => setSettings({ ...settings, announcementEn: e.target.value })}
                className="input-field"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-bold text-zinc-800">
                Titre principal (Hero)
              </label>
              <input
                required
                value={settings.heroTitleFr}
                onChange={(e) => setSettings({ ...settings, heroTitleFr: e.target.value })}
                className="input-field"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-bold text-zinc-800">
                Sous-titre principal (Hero)
              </label>
              <textarea
                rows={2}
                required
                value={settings.heroSubtitleFr}
                onChange={(e) => setSettings({ ...settings, heroSubtitleFr: e.target.value })}
                className="input-field min-h-[76px]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-zinc-800">
                <input
                  type="checkbox"
                  checked={settings.musicEnabled}
                  onChange={(e) => setSettings({ ...settings, musicEnabled: e.target.checked })}
                  className="h-4 w-4 accent-zinc-950"
                />
                Activer l&apos;ambiance musicale sur la boutique
              </label>
            </div>

            <div className="sm:col-span-2 mt-2 border-t border-zinc-100 pt-4">
              <p className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                Réseaux sociaux (affichés en pied de page — laissez vide pour masquer)
              </p>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-zinc-800">Instagram</label>
              <input
                type="url"
                value={settings.socialInstagram || ""}
                onChange={(e) => setSettings({ ...settings, socialInstagram: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-zinc-800">Facebook</label>
              <input
                type="url"
                value={settings.socialFacebook || ""}
                onChange={(e) => setSettings({ ...settings, socialFacebook: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-zinc-800">TikTok</label>
              <input
                type="url"
                value={settings.socialTiktok || ""}
                onChange={(e) => setSettings({ ...settings, socialTiktok: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-zinc-800">WhatsApp (lien wa.me)</label>
              <input
                type="url"
                value={settings.socialWhatsapp || ""}
                onChange={(e) => setSettings({ ...settings, socialWhatsapp: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-zinc-800">X (Twitter)</label>
              <input
                type="url"
                value={settings.socialX || ""}
                onChange={(e) => setSettings({ ...settings, socialX: e.target.value })}
                className="input-field"
              />
            </div>

            <div className="sm:col-span-2 pt-2">
              <button
                type="submit"
                disabled={saving}
                className="btn-primary py-2.5 text-xs uppercase tracking-wider"
              >
                {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                Enregistrer les paramètres généraux
              </button>
            </div>
          </form>

          {/* Diagnostic & test e-mail transactionnel */}
          {emailConfig && (
            <div className="mt-6 space-y-4 border-t border-zinc-100 pt-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <Mail className="mt-0.5 h-4 w-4 shrink-0 text-zinc-500" />
                  <div>
                    <h3 className="text-sm font-bold text-zinc-950">
                      Notifications e-mail (Resend)
                    </h3>
                    <p className="mt-0.5 text-xs text-zinc-500">
                      Confirmations client et alertes admin : nouvelle vente, livraison, annulation, remboursement, SAV.
                    </p>
                  </div>
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold ${
                    emailConfig.configured
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                      : "border-amber-200 bg-amber-50 text-amber-800"
                  }`}
                >
                  {emailConfig.configured ? (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  ) : (
                    <AlertCircle className="h-3.5 w-3.5" />
                  )}
                  {emailConfig.configured ? "Opérationnel" : "À compléter"}
                </span>
              </div>

              <div className="grid gap-3 rounded-xl border border-zinc-200 bg-zinc-50 p-4 text-xs sm:grid-cols-2">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                    Expéditeur (EMAIL_FROM)
                  </p>
                  <p className="mt-0.5 break-all font-semibold text-zinc-900">
                    {emailConfig.from}
                  </p>
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                    Alertes admin envoyées à
                  </p>
                  <p className="mt-0.5 break-all font-semibold text-zinc-900">
                    {emailConfig.adminRecipients.length > 0
                      ? emailConfig.adminRecipients.join(", ")
                      : "Aucune adresse (définissez ADMIN_EMAIL)"}
                  </p>
                </div>
              </div>

              {!emailConfig.configured && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-900">
                  <p className="font-bold">
                    Les e-mails ne partent pas encore automatiquement.
                  </p>
                  {emailConfig.missing.length > 0 && (
                    <p className="mt-1">
                      Variables manquantes sur Vercel :{" "}
                      <code className="rounded bg-white/70 px-1 py-0.5 font-mono">
                        {emailConfig.missing.join(", ")}
                      </code>
                    </p>
                  )}
                  {emailConfig.usingTestSender && (
                    <p className="mt-1">
                      L&apos;expéditeur actuel est l&apos;adresse de test Resend
                      (envoi limité à votre propre compte). Configurez{" "}
                      <code className="rounded bg-white/70 px-1 py-0.5 font-mono">
                        EMAIL_FROM
                      </code>{" "}
                      avec un domaine vérifié dans Resend.
                    </p>
                  )}
                  <p className="mt-1">
                    Résolvez la configuration puis redéployez. Les échecs restent visibles dans les messages d&apos;erreur ci-dessous.
                  </p>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleSendTestEmail}
                  disabled={testingEmail}
                  className="inline-flex items-center gap-2 rounded-xl border border-zinc-300 bg-white px-4 py-2.5 text-xs font-bold text-zinc-900 transition hover:border-zinc-950 hover:bg-zinc-50 disabled:opacity-50"
                >
                  {testingEmail ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Mail className="h-3.5 w-3.5" />
                  )}
                  {testingEmail ? "Envoi du test…" : "Envoyer un e-mail de test"}
                </button>
                {emailTestResult && (
                  <p
                    className={`flex-1 text-xs font-semibold ${
                      emailTestResult.type === "ok"
                        ? "text-emerald-700"
                        : "text-red-600"
                    }`}
                  >
                    {emailTestResult.text}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 3bis. IMAGES DES CATÉGORIES */}
      {activeSection === "categories" && (
        <div className="rounded-xl border border-zinc-200/90 bg-white p-5 sm:p-6 space-y-5">
          <div>
            <h3 className="text-sm font-bold text-zinc-950">
              Visuels des catégories (page d&apos;accueil)
            </h3>
            <p className="mt-0.5 text-xs text-zinc-500">
              Chaque image s&apos;affiche dans la grille « Collections » de l&apos;accueil.
              Retirez une image pour revenir au visuel par défaut.
            </p>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {CATEGORY_IMAGE_CARDS.map((cat) => (
              <ImageUploadField
                key={cat.id}
                label={cat.label}
                value={settings.categoryImages?.[cat.id] || cat.fallback}
                onChange={(url) => handleCategoryImageChange(cat.id, url)}
                aspectClassName="aspect-[4/5]"
                disabled={saving}
                onError={(msg) => setFeedback({ type: "err", text: msg })}
              />
            ))}
          </div>
        </div>
      )}

      {/* 4. PAIEMENT (VIREMENT BANCAIRE) */}
      {activeSection === "paiement" && (
        <div className="rounded-xl border border-zinc-200/90 bg-white p-5 sm:p-6">
          <h3 className="text-sm font-bold text-zinc-950">
            Coordonnées bancaires (virement SEPA / international)
          </h3>
          <p className="mt-1 text-xs text-zinc-500">
            Affichées au client sur `/commande` lorsqu&apos;il sélectionne le virement bancaire.
          </p>
          <form onSubmit={handleSaveForm} className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-zinc-800">IBAN</label>
              <input
                required
                type="text"
                value={settings.bankIban}
                onChange={(e) => setSettings({ ...settings, bankIban: e.target.value })}
                className="input-field font-mono"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-zinc-800">BIC / SWIFT</label>
              <input
                required
                type="text"
                value={settings.bankBic}
                onChange={(e) => setSettings({ ...settings, bankBic: e.target.value.toUpperCase() })}
                className="input-field font-mono uppercase"
              />
            </div>
            <div className="sm:col-span-2 pt-2">
              <button
                type="submit"
                disabled={saving}
                className="btn-primary py-2.5 text-xs uppercase tracking-wider"
              >
                {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                Enregistrer les coordonnées bancaires
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
