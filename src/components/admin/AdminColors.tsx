"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Archive,
  Check,
  Loader2,
  Palette,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Send,
  X,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { useAdminUI } from "@/components/admin/AdminUIProvider";
import { ColorStatus } from "@/types/store";

interface ColorRow {
  id: string;
  commercialName: string;
  commercialNameEn: string;
  hexCode: string;
  internalRef: string;
  status: ColorStatus;
}

type ColorForm = {
  commercialName: string;
  commercialNameEn: string;
  hexCode: string;
  internalRef: string;
  status: ColorStatus;
};

const STATUS_META: Record<
  ColorStatus,
  { label: string; badge: string; dot: string }
> = {
  draft: {
    label: "Brouillon",
    badge: "border-zinc-200 bg-zinc-50 text-zinc-600",
    dot: "bg-zinc-400",
  },
  validated: {
    label: "Validé",
    badge: "border-copper-500/25 bg-copper-100 text-copper-700",
    dot: "bg-copper-500",
  },
  published: {
    label: "Publié",
    badge: "border-emeraldBrand-700/20 bg-emeraldBrand-100 text-emeraldBrand-800",
    dot: "bg-emeraldBrand-700",
  },
  archived: {
    label: "Archivé",
    badge: "border-red-200 bg-red-50 text-red-700",
    dot: "bg-red-500",
  },
};

function normalizeHex(value: string): string | null {
  const clean = value.trim().toUpperCase();
  const withHash = clean.startsWith("#") ? clean : `#${clean}`;
  return /^#[0-9A-F]{6}$/.test(withHash) ? withHash : null;
}

function getContrastText(hex: string): string {
  const normalized = normalizeHex(hex) || "#E4E4E7";
  const r = parseInt(normalized.slice(1, 3), 16);
  const g = parseInt(normalized.slice(3, 5), 16);
  const b = parseInt(normalized.slice(5, 7), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62 ? "#111111" : "#FFFFFF";
}

function nextInternalRef(colors: ColorRow[]): string {
  let max = 0;
  for (const c of colors) {
    const match = /^ZMB-COL-(\d+)$/i.exec(c.internalRef.trim());
    if (match) max = Math.max(max, Number(match[1]));
  }
  return `ZMB-COL-${String(max + 1).padStart(3, "0")}`;
}

function emptyForm(colors: ColorRow[]): ColorForm {
  return {
    commercialName: "",
    commercialNameEn: "",
    hexCode: "#C86D3B",
    internalRef: nextInternalRef(colors),
    status: "draft",
  };
}

export function AdminColors() {
  const { refreshCatalog } = useStore();
  const { toast, confirmAction } = useAdminUI();

  const [colors, setColors] = useState<ColorRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ColorForm>(() => emptyForm([]));
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | ColorStatus>("all");

  const colorsRef = useRef<ColorRow[]>([]);
  const formRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    colorsRef.current = colors;
  }, [colors]);

  const fetchColors = useCallback(async (showLoader = true): Promise<ColorRow[] | null> => {
    if (showLoader) setLoading(true);
    setFetchError(null);
    try {
      const res = await fetch("/api/admin", { cache: "no-store" });
      if (!res.ok) {
        setFetchError("Impossible de charger les coloris.");
        return null;
      }
      const json = await res.json();
      const mapped: ColorRow[] = (json.colors || []).map((c: any) => ({
        id: c.id,
        commercialName: c.commercialName,
        commercialNameEn: c.commercialNameEn || c.commercialName,
        hexCode: String(c.hexCode || "#000000").toUpperCase(),
        internalRef: c.internalRef,
        status: c.status as ColorStatus,
      }));
      setColors(mapped);
      return mapped;
    } catch {
      setFetchError("Erreur réseau lors du chargement des coloris.");
      return null;
    } finally {
      if (showLoader) setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const list = await fetchColors(true);
      if (!cancelled && list) {
        setForm((prev) => ({ ...prev, internalRef: nextInternalRef(list) }));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [fetchColors]);

  const handleAction = async (
    payload: Record<string, unknown>,
    successMsg: string
  ): Promise<ColorRow[] | null> => {
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const refreshed = await fetchColors(false);
        await refreshCatalog();
        toast.success(successMsg);
        return refreshed || colorsRef.current;
      }
      const json = await res.json().catch(() => ({}));
      toast.error(json.error || "Action refusée.");
      return null;
    } catch {
      toast.error("Erreur réseau.");
      return null;
    }
  };

  const resetForm = (nextColors = colorsRef.current) => {
    setEditingId(null);
    setFormError(null);
    setForm(emptyForm(nextColors));
  };

  const startEdit = (color: ColorRow) => {
    setEditingId(color.id);
    setFormError(null);
    setForm({
      commercialName: color.commercialName,
      commercialNameEn: color.commercialNameEn,
      hexCode: color.hexCode.toUpperCase(),
      internalRef: color.internalRef,
      status: color.status,
    });
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      window.requestAnimationFrame(() => {
        formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const name = form.commercialName.trim();
    const nameEn = form.commercialNameEn.trim() || name;
    const hex = normalizeHex(form.hexCode);
    const ref = form.internalRef.trim().toUpperCase();

    if (name.length < 2) {
      setFormError("Le nom commercial français doit contenir au moins 2 caractères.");
      return;
    }
    if (!hex) {
      setFormError("Le code couleur doit être un hexadécimal valide au format #RRGGBB.");
      return;
    }
    if (ref.length < 2) {
      setFormError("La référence interne est obligatoire.");
      return;
    }

    const duplicate = colors.some(
      (c) => c.id !== editingId && c.internalRef.trim().toUpperCase() === ref
    );
    if (duplicate) {
      setFormError(`La référence « ${ref} » est déjà utilisée par un autre coloris.`);
      return;
    }

    setSaving(true);
    const successMsg = editingId
      ? `Coloris « ${name} » mis à jour.`
      : `Coloris « ${name} » créé.`;
    const refreshed = await handleAction(
      {
        action: "upsert_color",
        ...(editingId ? { id: editingId } : {}),
        commercialName: name,
        commercialNameEn: nameEn,
        hexCode: hex,
        internalRef: ref,
        status: form.status,
      },
      successMsg
    );
    setSaving(false);

    if (refreshed) {
      setEditingId(null);
      setFormError(null);
      setForm(emptyForm(refreshed));
    }
  };

  const handleChangeStatus = async (color: ColorRow, status: ColorStatus) => {
    setBusyId(color.id);
    const refreshed = await handleAction(
      {
        action: "upsert_color",
        id: color.id,
        commercialName: color.commercialName,
        commercialNameEn: color.commercialNameEn,
        hexCode: color.hexCode,
        internalRef: color.internalRef,
        status,
      },
      `Statut du coloris « ${color.commercialName} » mis à jour.`
    );
    setBusyId(null);
    if (refreshed && editingId === color.id) {
      resetForm(refreshed);
    }
  };

  const handleArchive = async (color: ColorRow) => {
    const ok = await confirmAction({
      title: `Archiver le coloris « ${color.commercialName} »`,
      description:
        "Ce coloris ne sera plus visible sur la boutique publique. Vous pourrez le restaurer en brouillon à tout moment.",
      confirmLabel: "Archiver",
      danger: true,
    });
    if (ok) {
      await handleChangeStatus(color, "archived");
    }
  };

  const stats = useMemo(
    () => ({
      total: colors.length,
      published: colors.filter((c) => c.status === "published").length,
      validated: colors.filter((c) => c.status === "validated").length,
      archived: colors.filter((c) => c.status === "archived").length,
    }),
    [colors]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return colors.filter((c) => {
      const matchStatus = statusFilter === "all" || c.status === statusFilter;
      const matchQuery =
        !q ||
        [c.commercialName, c.commercialNameEn, c.internalRef, c.hexCode].some((value) =>
          value.toLowerCase().includes(q)
        );
      return matchStatus && matchQuery;
    });
  }, [colors, query, statusFilter]);

  const previewHex = normalizeHex(form.hexCode) || "#E4E4E7";
  const previewText = getContrastText(previewHex);

  if (loading) {
    return (
      <div className="font-admin space-y-6">
        <div className="flex flex-col gap-2">
          <div className="h-5 w-32 animate-pulse rounded-md bg-zinc-200" />
          <div className="h-8 w-72 animate-pulse rounded-lg bg-zinc-200" />
          <div className="h-4 w-96 max-w-full animate-pulse rounded-md bg-zinc-100" />
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="h-24 animate-pulse rounded-2xl border border-zinc-200 bg-white p-4">
              <div className="h-3 w-24 rounded bg-zinc-100" />
              <div className="mt-3 h-7 w-16 rounded bg-zinc-200" />
            </div>
          ))}
        </div>
        <div className="grid gap-6 xl:grid-cols-12">
          <div className="h-[430px] animate-pulse rounded-2xl border border-zinc-200 bg-white xl:col-span-4" />
          <div className="h-[430px] animate-pulse rounded-2xl border border-zinc-200 bg-white xl:col-span-8" />
        </div>
      </div>
    );
  }

  return (
    <div className="font-admin space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-400">
            Catalogue
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-zinc-950">
            Nomenclature des couleurs
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-zinc-500">
            Créez, validez et publiez les noms commerciaux de vos coloris. Chaque
            coloris publié alimente le sélecteur de la boutique.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={async () => {
              const list = await fetchColors(false);
              if (list) toast.success("Liste des coloris actualisée.");
            }}
            className="btn-secondary py-2.5 text-xs"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Actualiser
          </button>
          <button
            type="button"
            onClick={() => {
              resetForm();
              formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
            }}
            className="btn-primary py-2.5 text-xs uppercase tracking-wider"
          >
            <Plus className="h-3.5 w-3.5" />
            Nouveau coloris
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: "Total coloris",
            value: stats.total,
            filter: "all" as const,
            accent: "bg-zinc-900 text-white",
          },
          {
            label: "Publiés",
            value: stats.published,
            filter: "published" as const,
            accent: "bg-emeraldBrand-700 text-white",
          },
          {
            label: "Validés",
            value: stats.validated,
            filter: "validated" as const,
            accent: "bg-copper-500 text-white",
          },
          {
            label: "Archivés",
            value: stats.archived,
            filter: "archived" as const,
            accent: "bg-red-600 text-white",
          },
        ].map((item) => {
          const active = statusFilter === item.filter;
          return (
            <button
              key={item.label}
              type="button"
              onClick={() => setStatusFilter(item.filter)}
              className={`rounded-2xl border bg-white p-4 text-left transition ${
                active
                  ? "border-zinc-950 shadow-[0_12px_30px_-18px_rgba(9,9,11,0.55)]"
                  : "border-zinc-200 hover:border-zinc-300"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-zinc-500">
                  {item.label}
                </p>
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-lg text-[10px] font-bold ${item.accent}`}
                >
                  {item.value}
                </span>
              </div>
              <p className="mt-3 font-display text-2xl font-bold text-zinc-950">
                {item.value}
              </p>
              <p className="mt-1 text-[11px] text-zinc-500">
                {active ? "Filtre actif" : "Cliquer pour filtrer"}
              </p>
            </button>
          );
        })}
      </div>

      {fetchError && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          <span className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            {fetchError}
          </span>
          <button
            type="button"
            onClick={() => fetchColors(true)}
            className="rounded-lg border border-red-200 bg-white px-3 py-1.5 text-[11px] font-bold text-red-700 transition hover:bg-red-100"
          >
            Réessayer
          </button>
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-12">
        {/* Form panel */}
        <div ref={formRef} className="scroll-mt-6 xl:col-span-4">
          <div className="card-surface overflow-hidden xl:sticky xl:top-6">
            <div className="border-b border-zinc-100 px-5 py-4">
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-zinc-950 text-white">
                  <Palette className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <h3 className="font-display text-base font-bold text-zinc-950">
                    {editingId ? "Modifier le coloris" : "Créer un coloris"}
                  </h3>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-zinc-500">
                    {editingId
                      ? "Mettez à jour la nomenclature puis enregistrez."
                      : "Ajoutez un nouveau nom commercial à votre nuancier."}
                  </p>
                </div>
              </div>
              {editingId && (
                <button
                  type="button"
                  onClick={() => resetForm()}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 px-2.5 py-1 text-[11px] font-semibold text-zinc-600 transition hover:bg-zinc-100"
                >
                  <X className="h-3 w-3" />
                  Annuler la modification
                </button>
              )}
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 p-5">
              {/* Live preview */}
              <div
                className="relative overflow-hidden rounded-2xl border border-black/10 p-4 shadow-inner"
                style={{ backgroundColor: previewHex }}
              >
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/20 via-transparent to-black/10"
                />
                <div className="relative" style={{ color: previewText }}>
                  <p className="text-[10px] font-bold uppercase tracking-[0.22em] opacity-70">
                    Aperçu
                  </p>
                  <p className="mt-1 font-display text-lg font-bold leading-tight">
                    {form.commercialName.trim() || "Nom du coloris"}
                  </p>
                  <p className="mt-0.5 text-[11px] opacity-80">
                    {form.commercialNameEn.trim() || "English commercial name"}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[10px] font-semibold">
                    <span className="rounded-md bg-black/10 px-1.5 py-0.5 font-mono">
                      {previewHex}
                    </span>
                    <span className="rounded-md bg-black/10 px-1.5 py-0.5 font-mono">
                      {form.internalRef.trim().toUpperCase() || "ZMB-COL-000"}
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-bold text-zinc-700">
                  Nom commercial FR *
                </label>
                <input
                  required
                  value={form.commercialName}
                  onChange={(e) => {
                    setForm({ ...form, commercialName: e.target.value });
                    setFormError(null);
                  }}
                  placeholder="Rouge Turc"
                  className="input-field"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-bold text-zinc-700">
                  Nom commercial EN
                </label>
                <input
                  value={form.commercialNameEn}
                  onChange={(e) => setForm({ ...form, commercialNameEn: e.target.value })}
                  placeholder="Turkish Red"
                  className="input-field"
                />
                <p className="mt-1 text-[10px] text-zinc-400">
                  Laisser vide pour réutiliser le nom français.
                </p>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-bold text-zinc-700">
                  Code couleur hexadécimal *
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    aria-label="Sélectionner une couleur"
                    value={previewHex}
                    onChange={(e) => {
                      setForm({ ...form, hexCode: e.target.value.toUpperCase() });
                      setFormError(null);
                    }}
                    className="h-[44px] w-12 shrink-0 cursor-pointer rounded-xl border border-zinc-300 bg-white p-1"
                  />
                  <input
                    required
                    value={form.hexCode}
                    onChange={(e) => {
                      setForm({ ...form, hexCode: e.target.value.toUpperCase() });
                      setFormError(null);
                    }}
                    onBlur={(e) => {
                      const normalized = normalizeHex(e.target.value);
                      if (normalized) setForm({ ...form, hexCode: normalized });
                    }}
                    placeholder="#C86D3B"
                    maxLength={7}
                    className="input-field flex-1 font-mono uppercase tracking-wide"
                  />
                </div>
                <p className="mt-1 text-[10px] text-zinc-400">
                  Format attendu : #RRGGBB (ex. #C86D3B).
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-zinc-700">
                    Référence interne *
                  </label>
                  <input
                    required
                    value={form.internalRef}
                    onChange={(e) => {
                      setForm({ ...form, internalRef: e.target.value.toUpperCase() });
                      setFormError(null);
                    }}
                    placeholder="ZMB-COL-008"
                    className="input-field font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-zinc-700">
                    Statut
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm({ ...form, status: e.target.value as ColorStatus })
                    }
                    className="input-field"
                  >
                    <option value="draft">Brouillon</option>
                    <option value="validated">Validé</option>
                    <option value="published">Publié</option>
                    <option value="archived">Archivé</option>
                  </select>
                </div>
              </div>

              {formError && (
                <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-[11px] font-medium text-red-700">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="submit"
                  disabled={saving}
                  className="btn-primary flex-1 py-2.5 text-xs uppercase tracking-wider disabled:opacity-60"
                >
                  {saving ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : editingId ? (
                    <Save className="h-3.5 w-3.5" />
                  ) : (
                    <Plus className="h-3.5 w-3.5" />
                  )}
                  {editingId ? "Enregistrer" : "Créer le coloris"}
                </button>
                <button
                  type="button"
                  onClick={() => resetForm()}
                  className="btn-secondary py-2.5 text-xs"
                >
                  {editingId ? "Annuler" : "Réinitialiser"}
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* List panel */}
        <div className="min-w-0 xl:col-span-8">
          <div className="card-surface overflow-hidden">
            <div className="flex flex-col gap-3 border-b border-zinc-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
              <div>
                <h3 className="font-display text-base font-bold text-zinc-950">
                  Nuancier
                </h3>
                <p className="mt-0.5 text-[11px] text-zinc-500">
                  {filtered.length} coloris affiché{filtered.length > 1 ? "s" : ""} sur{" "}
                  {colors.length}
                </p>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Rechercher un coloris…"
                    className="input-field min-w-0 pl-9 sm:w-56"
                  />
                </div>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as "all" | ColorStatus)}
                  className="input-field sm:w-40"
                  aria-label="Filtrer par statut"
                >
                  <option value="all">Tous les statuts</option>
                  <option value="draft">Brouillons</option>
                  <option value="validated">Validés</option>
                  <option value="published">Publiés</option>
                  <option value="archived">Archivés</option>
                </select>
              </div>
            </div>

            {colors.length === 0 ? (
              <div className="p-10 text-center">
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-400">
                  <Palette className="h-5 w-5" />
                </span>
                <p className="mt-3 text-sm font-semibold text-zinc-950">
                  Aucun coloris pour le moment
                </p>
                <p className="mx-auto mt-1 max-w-sm text-xs text-zinc-500">
                  Créez votre premier coloris avec le formulaire ci-contre pour
                  lancer votre nuancier.
                </p>
              </div>
            ) : filtered.length === 0 ? (
              <div className="p-10 text-center">
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-400">
                  <Search className="h-5 w-5" />
                </span>
                <p className="mt-3 text-sm font-semibold text-zinc-950">
                  Aucun coloris ne correspond aux filtres
                </p>
                <p className="mt-1 text-xs text-zinc-500">
                  Modifiez votre recherche ou réinitialisez les filtres.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setStatusFilter("all");
                  }}
                  className="btn-secondary mt-4 text-xs"
                >
                  Réinitialiser les filtres
                </button>
              </div>
            ) : (
              <div className="divide-y divide-zinc-100">
                {filtered.map((color) => {
                  const isEditing = editingId === color.id;
                  const cfg = STATUS_META[color.status];
                  const isBusy = busyId === color.id;
                  const swatchText = getContrastText(color.hexCode);
                  return (
                    <div
                      key={color.id}
                      className={`flex flex-col gap-4 p-4 transition sm:flex-row sm:items-center sm:justify-between sm:p-5 ${
                        isEditing ? "bg-copper-100/25" : "hover:bg-zinc-50/70"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-4">
                        <div
                          className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-black/10 text-[10px] font-bold shadow-inner"
                          style={{ backgroundColor: color.hexCode, color: swatchText }}
                          aria-hidden
                        >
                          {color.hexCode.replace("#", "")}
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="truncate text-sm font-bold text-zinc-950">
                              {color.commercialName}
                            </p>
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-bold ${cfg.badge}`}
                            >
                              <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
                              {cfg.label}
                            </span>
                          </div>
                          <p className="mt-0.5 truncate text-xs text-zinc-500">
                            {color.commercialNameEn}
                          </p>
                          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-zinc-500">
                            <span className="rounded-md bg-zinc-100 px-1.5 py-0.5 font-mono font-semibold text-zinc-700">
                              {color.internalRef}
                            </span>
                            <span className="font-mono">{color.hexCode}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                        {isEditing ? (
                          <span className="inline-flex items-center gap-1.5 rounded-lg border border-copper-500/25 bg-copper-100 px-2.5 py-1.5 text-[11px] font-bold text-copper-700">
                            <Pencil className="h-3 w-3" />
                            Modification en cours
                          </span>
                        ) : (
                          <>
                            {color.status !== "archived" && (
                              <button
                                type="button"
                                onClick={() => startEdit(color)}
                                disabled={isBusy}
                                title="Modifier ce coloris"
                                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-zinc-700 transition hover:border-zinc-950 hover:text-zinc-950 disabled:opacity-50"
                              >
                                <Pencil className="h-3 w-3" />
                                Modifier
                              </button>
                            )}

                            {color.status === "draft" && (
                              <button
                                type="button"
                                onClick={() => handleChangeStatus(color, "validated")}
                                disabled={isBusy}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-copper-500/20 bg-copper-100 px-2.5 py-1.5 text-[11px] font-bold text-copper-700 transition hover:bg-copper-500 hover:text-white disabled:opacity-50"
                              >
                                {isBusy ? (
                                  <Loader2 className="h-3 w-3 animate-spin" />
                                ) : (
                                  <Check className="h-3 w-3" />
                                )}
                                Valider
                              </button>
                            )}

                            {color.status === "validated" && (
                              <button
                                type="button"
                                onClick={() => handleChangeStatus(color, "published")}
                                disabled={isBusy}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-emeraldBrand-700 px-2.5 py-1.5 text-[11px] font-bold text-white transition hover:bg-emeraldBrand-800 disabled:opacity-50"
                              >
                                {isBusy ? (
                                  <Loader2 className="h-3 w-3 animate-spin" />
                                ) : (
                                  <Send className="h-3 w-3" />
                                )}
                                Publier
                              </button>
                            )}

                            {color.status === "archived" ? (
                              <button
                                type="button"
                                onClick={() => handleChangeStatus(color, "draft")}
                                disabled={isBusy}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-zinc-700 transition hover:border-zinc-950 hover:text-zinc-950 disabled:opacity-50"
                              >
                                {isBusy ? (
                                  <Loader2 className="h-3 w-3 animate-spin" />
                                ) : (
                                  <RotateCcw className="h-3 w-3" />
                                )}
                                Restaurer en brouillon
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleArchive(color)}
                                disabled={isBusy}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-[11px] font-bold text-red-700 transition hover:bg-red-100 disabled:opacity-50"
                              >
                                {isBusy ? (
                                  <Loader2 className="h-3 w-3 animate-spin" />
                                ) : (
                                  <Archive className="h-3 w-3" />
                                )}
                                Archiver
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
