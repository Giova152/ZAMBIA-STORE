"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Settings, Tag, Building2, CreditCard } from "lucide-react";

interface StoreSettings {
  storeName: string;
  defaultCurrency: string;
  siteUrl: string;
  freeShippingThresholdCents: number;
  standardShippingCents: number;
  flocageFeeCents: number;
  badgeFeeCents: number;
  bankIban: string;
  bankBic: string;
  promoCodes: Array<{
    code: string;
    discountPercent: number;
    active: boolean;
  }>;
}

export function AdminSettings() {
  const [settings, setSettings] = useState<StoreSettings>({
    storeName: "ZAMBIA STORE",
    defaultCurrency: "EUR",
    siteUrl: "",
    freeShippingThresholdCents: 8000,
    standardShippingCents: 500,
    flocageFeeCents: 500,
    badgeFeeCents: 300,
    bankIban: "",
    bankBic: "",
    promoCodes: [],
  });
  const [loading, setLoading] = useState(true);
  const [activeSection, setActiveSection] = useState("general");

  const fetchSettings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin", { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        setSettings(json.settings || settings);
      }
    } catch {
      // Ignorer
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget as HTMLFormElement);
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_settings",
          settings: {
            storeName: String(fd.get("storeName") || settings.storeName),
            defaultCurrency: String(fd.get("defaultCurrency") || settings.defaultCurrency),
            siteUrl: String(fd.get("siteUrl") || settings.siteUrl),
            freeShippingThresholdCents: Math.round(
              Number(fd.get("freeShippingThreshold") || settings.freeShippingThresholdCents)
            ),
            standardShippingCents: Math.round(
              Number(fd.get("standardShipping") || settings.standardShippingCents)
            ),
            flocageFeeCents: Math.round(
              Number(fd.get("flocageFee") || settings.flocageFeeCents)
            ),
            badgeFeeCents: Math.round(
              Number(fd.get("badgeFee") || settings.badgeFeeCents)
            ),
            bankIban: String(fd.get("bankIban") || settings.bankIban),
            bankBic: String(fd.get("bankBic") || settings.bankBic),
            promoCodes: settings.promoCodes,
          },
        }),
      });
      if (res.ok) {
        await fetchSettings();
        alert("Paramètres enregistrés.");
      } else {
        const json = await res.json().catch(() => ({}));
        alert(json.error || "Échec de l'enregistrement.");
      }
    } catch {
      alert("Erreur réseau.");
    }
  };

  const handleAddPromo = (e: React.FormEvent) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget as HTMLFormElement);
    const code = String(fd.get("promoCode") || "").trim().toUpperCase();
    const pct = Number(fd.get("promoPct") || 0);
    if (!code || !pct) return;
    setSettings({
      ...settings,
      promoCodes: [
        ...settings.promoCodes,
        { code, discountPercent: pct, active: true },
      ],
    });
    // TODO: persist via API
  };

  if (loading) {
    return (
      <div className="font-admin flex flex-col items-center justify-center py-20 text-center">
        <p className="text-sm text-zinc-600">Chargement des paramètres…</p>
      </div>
    );
  }

  return (
    <div className="font-admin space-y-6">
      <h2 className="font-display text-xl font-bold text-zinc-950">
        Paramètres Boutique
      </h2>

      {/* Navigation rapide */}
      <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
        {["general", "promo", "paiement"].map((section) => (
          <button
            key={section}
            type="button"
            onClick={() => setActiveSection(section)}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition ${
              activeSection === section
                ? "bg-zinc-950 text-white"
                : "bg-white text-zinc-700 border border-zinc-200 hover:bg-zinc-50"
            }`}
          >
            {section === "general" ? "Général" : section === "promo" ? "Codes promo" : "Paiement"}
          </button>
        ))}
      </div>

      {activeSection === "general" && (
        <div className="card-surface p-5 sm:p-6 space-y-5">
          <form onSubmit={handleSave} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="text-[11px] font-bold text-zinc-700 block mb-1">
                Nom de la boutique
              </label>
              <input
                required
                value={settings.storeName}
                onChange={(e) =>
                  setSettings({ ...settings, storeName: e.target.value })
                }
                className="input-field"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-zinc-700 block mb-1">
                Devise par défaut
              </label>
              <select
                value={settings.defaultCurrency}
                onChange={(e) =>
                  setSettings({ ...settings, defaultCurrency: e.target.value })
                }
                className="input-field"
              >
                <option value="EUR">EUR (€)</option>
                <option value="USD">USD ($)</option>
                <option value="XAF">XAF (FCFA)</option>
                <option value="XOF">XOF (FCFA)</option>
                <option value="ZMW">ZMW (Kwacha zambien)</option>
              </select>
            </div>
            <div>
              <label className="text-[11px] font-bold text-zinc-700 block mb-1">
                URL du site
              </label>
              <input
                type="url"
                value={settings.siteUrl}
                onChange={(e) =>
                  setSettings({ ...settings, siteUrl: e.target.value })
                }
                placeholder="https://zambia-store.com"
                className="input-field"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-zinc-700 block mb-1">
                Seuil livraison offerte (€)
              </label>
              <input
                type="number"
                value={settings.freeShippingThresholdCents / 100}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    freeShippingThresholdCents: Math.round(
                      Number(e.target.value || 0) * 100
                    ),
                  })
                }
                className="input-field"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-zinc-700 block mb-1">
                Frais de port standard (€)
              </label>
              <input
                type="number"
                step="0.5"
                value={settings.standardShippingCents / 100}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    standardShippingCents: Math.round(
                      Number(e.target.value || 0) * 100
                    ),
                  })
                }
                className="input-field"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-zinc-700 block mb-1">
                Frais flocage (€)
              </label>
              <input
                type="number"
                step="0.5"
                value={settings.flocageFeeCents / 100}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    flocageFeeCents: Math.round(
                      Number(e.target.value || 0) * 100
                    ),
                  })
                }
                className="input-field"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-zinc-700 block mb-1">
                Frais écusson (€)
              </label>
              <input
                type="number"
                step="0.5"
                value={settings.badgeFeeCents / 100}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    badgeFeeCents: Math.round(
                      Number(e.target.value || 0) * 100
                    ),
                  })
                }
                className="input-field"
              />
            </div>
            <div className="lg:col-span-3 flex items-end">
              <button
                type="submit"
                className="btn-primary py-2.5 text-xs uppercase tracking-wider"
              >
                <Settings className="h-3.5 w-3.5 mr-1.5" />
                Enregistrer les paramètres
              </button>
            </div>
          </form>
        </div>
      )}

      {activeSection === "promo" && (
        <div className="card-surface p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <form
              onSubmit={handleAddPromo}
              className="flex flex-col sm:flex-row gap-3 flex-1"
            >
              <input
                type="text"
                name="promoCode"
                placeholder="Code (ex: ZAMBIA10)"
                className="input-field"
              />
              <input
                type="number"
                name="promoPct"
                placeholder="%"
                className="input-field w-20"
              />
              <button type="submit" className="btn-primary px-4 py-2 text-xs">
                Ajouter
              </button>
            </form>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse divide-y divide-zinc-200">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50">
                  <th className="px-4 py-3 text-[10px] font-bold uppercase text-zinc-500">
                    Code
                  </th>
                  <th className="px-4 py-3 text-[10px] font-bold uppercase text-zinc-500">
                    Réduction
                  </th>
                  <th className="px-4 py-3 text-[10px] font-bold uppercase text-zinc-500">
                    Actif
                  </th>
                  <th className="px-4 py-3 text-[10px] font-bold uppercase text-zinc-500 text-right">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody>
                {settings.promoCodes.map((p, idx) => (
                  <tr key={idx}>
                    <td className="px-4 py-3 font-bold text-zinc-950">
                      {p.code}
                    </td>
                    <td className="px-4 py-3 text-zinc-600">
                      -{p.discountPercent}%
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          p.active
                            ? "bg-emeraldBrand-100 text-emeraldBrand-800"
                            : "bg-zinc-100 text-zinc-600"
                        }`}
                      >
                        {p.active ? "Oui" : "Non"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        className="text-xs font-bold text-red-600 hover:text-red-700"
                      >
                        Supprimer
                      </button>
                    </td>
                  </tr>
                ))}
                {settings.promoCodes.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-sm text-zinc-500">
                      Aucun code promo configuré.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeSection === "paiement" && (
        <div className="card-surface p-5 sm:p-6 space-y-5">
          <h3 className="font-display font-bold text-lg text-zinc-950">
            Coordonnées bancaires (virement)
          </h3>
          <form onSubmit={handleSave} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="text-[11px] font-bold text-zinc-700 block mb-1">
                IBAN
              </label>
              <input
                type="text"
                value={settings.bankIban}
                onChange={(e) =>
                  setSettings({ ...settings, bankIban: e.target.value })
                }
                placeholder="FR76 1234 5678 9012 3456 7890 123"
                className="input-field font-mono"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-zinc-700 block mb-1">
                BIC
              </label>
              <input
                type="text"
                value={settings.bankBic}
                onChange={(e) =>
                  setSettings({ ...settings, bankBic: e.target.value })
                }
                placeholder="CEPAFRPPXXX"
                className="input-field font-mono uppercase"
              />
            </div>
            <div className="lg:col-span-3">
              <p className="text-sm text-zinc-500">
                Ces coordonnées apparaissent sur la page de paiement lorsque le client
                choisit le virement bancaire.
              </p>
            </div>
            <div className="lg:col-span-3 flex items-end">
              <button
                type="submit"
                className="btn-primary py-2.5 text-xs uppercase tracking-wider"
              >
                <Building2 className="h-3.5 w-3.5 mr-1.5" />
                Enregistrer
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
