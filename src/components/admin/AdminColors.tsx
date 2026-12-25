"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Palette, Save, X, Trash2 } from "lucide-react";

interface ColorRow {
  id: string;
  commercialName: string;
  commercialNameEn: string;
  hexCode: string;
  internalRef: string;
  status: "draft" | "validated" | "published" | "archived";
}

import { useAdminUI } from "@/components/admin/AdminUIProvider";

export function AdminColors() {
  const { toast, confirmAction } = useAdminUI();
  const [colors, setColors] = useState<ColorRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Création / édition
  const [form, setForm] = useState({
    commercialName: "",
    commercialNameEn: "",
    hexCode: "#8C4A27",
    internalRef: `ZMB-COL-${Math.floor(100 + Math.random() * 900)}`,
    status: "draft" as const,
  });

  const fetchColors = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin", { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        setColors(
          (json.colors || []).map((c: any) => ({
            id: c.id,
            commercialName: c.commercialName,
            commercialNameEn: c.commercialNameEn || c.commercialName,
            hexCode: c.hexCode,
            internalRef: c.internalRef,
            status: c.status,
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
    fetchColors();
  }, [fetchColors]);

  const handleAction = async (payload: Record<string, unknown>, successMsg: string) => {
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        await fetchColors();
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
    const ok = await handleAction(
      {
        action: "upsert_color",
        commercialName: form.commercialName,
        commercialNameEn: form.commercialNameEn || form.commercialName,
        hexCode: form.hexCode,
        internalRef: form.internalRef,
        status: form.status,
      },
      `Coloris "${form.commercialName}" enregistré.`
    );
    if (ok) {
      setForm({
        commercialName: "",
        commercialNameEn: "",
        hexCode: "#8C4A27",
        internalRef: `ZMB-COL-${Math.floor(100 + Math.random() * 900)}`,
        status: "draft",
      });
      setEditingId(null);
    }
  };

  const handleUpdate = async (e: React.FormEvent, color: ColorRow) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget as HTMLFormElement);
    const ok = await handleAction(
      {
        action: "upsert_color",
        id: color.id,
        commercialName: String(fd.get("name") || color.commercialName),
        commercialNameEn: color.commercialNameEn,
        hexCode: String(fd.get("hex") || color.hexCode),
        internalRef: color.internalRef,
        status: color.status,
      },
      `Coloris "${color.commercialName}" mis à jour.`
    );
    if (ok) setEditingId(null);
  };

  const handleChangeStatus = async (color: ColorRow, status: ColorRow["status"]) => {
    await handleAction(
      {
        action: "upsert_color",
        id: color.id,
        commercialName: color.commercialName,
        commercialNameEn: color.commercialNameEn,
        hexCode: color.hexCode,
        internalRef: color.internalRef,
        status,
      },
      `Statut du coloris "${color.commercialName}" mis à jour.`
    );
  };

  const handleDelete = async (color: ColorRow) => {
    const ok = await confirmAction({
      title: `Archiver le coloris « ${color.commercialName} »`,
      description: "Ce coloris ne sera plus visible sur la boutique publique.",
      confirmLabel: "Archiver",
      danger: true,
    });
    if (ok) {
      await handleChangeStatus(color, "archived");
    }
  };

  const statusConfig: Record<ColorRow["status"], { label: string; bg: string; text: string }> = {
    draft: { label: "Brouillon", bg: "bg-zinc-100", text: "text-zinc-600" },
    validated: { label: "Validé", bg: "bg-copper-100", text: "text-copper-700" },
    published: { label: "Publié", bg: "bg-emeraldBrand-100", text: "text-emeraldBrand-800" },
    archived: { label: "Archivé", bg: "bg-red-100", text: "text-red-700" },
  };

  if (loading) {
    return (
      <div className="font-admin flex flex-col items-center justify-center py-20 text-center">
        <p className="text-sm text-zinc-600">Chargement des coloris…</p>
      </div>
    );
  }

  return (
    <div className="font-admin space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-zinc-950">
            Nomenclature des couleurs
          </h2>
          <p className="text-sm text-zinc-500">
            Créez, validez et publiez les noms commerciaux de vos coloris.
          </p>
        </div>
      </div>

      {/* Create / Edit Form */}
      <div className="card-surface p-5 sm:p-6">
        <div className="flex items-center gap-2 mb-4">
          <Palette className="h-4 w-4 text-copper-600" />
          <h3 className="font-display font-bold text-lg text-zinc-950">
            {editingId ? "Modifier le coloris" : "Créer un coloris"}
          </h3>
        </div>
        <form onSubmit={editingId ? (e) => handleUpdate(e, colors.find((c) => c.id === editingId)!) : handleCreate} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <label className="text-[11px] font-bold text-zinc-700 block mb-1">
              Nom commercial FR
            </label>
            <input
              required
              value={form.commercialName}
              onChange={(e) => setForm({ ...form, commercialName: e.target.value })}
              placeholder="Rouge Turc"
              className="input-field"
            />
          </div>
          <div className="lg:col-span-2">
            <label className="text-[11px] font-bold text-zinc-700 block mb-1">
              Nom commercial EN
            </label>
            <input
              value={form.commercialNameEn}
              onChange={(e) => setForm({ ...form, commercialNameEn: e.target.value })}
              placeholder="Turkish Red"
              className="input-field"
            />
          </div>
          <div className="flex items-end">
            <div className="flex gap-2">
              <input
                type="color"
                value={form.hexCode}
                onChange={(e) => setForm({ ...form, hexCode: e.target.value })}
                className="h-9 w-12 cursor-pointer rounded-lg border border-sand-300"
              />
              <input
                required
                value={form.hexCode}
                onChange={(e) => setForm({ ...form, hexCode: e.target.value })}
                className="input-field ml-2"
              />
            </div>
          </div>
          <div>
            <label className="text-[11px] font-bold text-zinc-700 block mb-1">
              Référence interne
            </label>
            <input
              required
              value={form.internalRef}
              onChange={(e) => setForm({ ...form, internalRef: e.target.value })}
              placeholder="ZMB-COL-008"
              className="input-field"
            />
          </div>
          <div>
            <label className="text-[11px] font-bold text-zinc-700 block mb-1">
              Statut
            </label>
            <select
              value={form.status}
              onChange={(e) =>
                setForm({ ...form, status: e.target.value as any })
              }
              className="input-field"
            >
              <option value="draft">Brouillon</option>
              <option value="validated">Validé</option>
              <option value="published">Publié</option>
              <option value="archived">Archivé</option>
            </select>
          </div>
          <div className="lg:col-span-2 flex items-end gap-2">
            <button
              type="button"
              onClick={() => setEditingId(null)}
              className="btn-secondary py-2.5 text-xs"
            >
              <X className="h-3.5 w-3.5 mr-1.5" />
              Annuler
            </button>
            <button
              type="submit"
              className="btn-primary py-2.5 text-xs uppercase tracking-wider"
            >
              <Save className="h-3.5 w-3.5 mr-1.5" />
              {editingId ? "Enregistrer" : "Créer le coloris"}
            </button>
          </div>
        </form>
      </div>

      {/* List */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {colors.length === 0 ? (
          <div className="lg:col-span-3 card-surface p-8 text-center">
            <p className="text-sm text-zinc-500">Aucun coloris pour le moment.</p>
          </div>
        ) : (
          colors.map((c) => {
            const isEditing = editingId === c.id;
            const cfg = statusConfig[c.status];
            return (
              <div key={c.id} className="card-surface p-4 sm:p-5">
                <div className="flex items-center justify-between gap-3 mb-3">
                  <div className="flex items-center gap-3">
                    <span
                      className="h-10 w-10 shrink-0 rounded-xl border border-black/15 shadow-inner"
                      style={{ backgroundColor: c.hexCode }}
                    />
                    <div>
                      <p className="font-bold text-zinc-950">
                        {c.commercialName}
                      </p>
                      <p className="text-[11px] text-zinc-500">
                        {c.internalRef} • {c.hexCode}
                      </p>
                    </div>
                  </div>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${cfg.bg} ${cfg.text}`}>
                    {cfg.label}
                  </span>
                </div>

                {isEditing ? (
                  <form
                    onSubmit={(e) => handleUpdate(e, c)}
                    className="flex gap-1.5 mt-3"
                  >
                    <input
                      name="name"
                      defaultValue={c.commercialName}
                      className="input-field flex-1 text-xs"
                    />
                    <input
                      name="hex"
                      defaultValue={c.hexCode}
                      className="input-field w-20 text-xs"
                    />
                    <button
                      type="submit"
                      className="rounded-lg bg-zinc-100 px-2.5 py-1 text-[11px] font-bold text-zinc-900 hover:bg-zinc-200"
                    >
                      OK
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="rounded-lg px-2.5 py-1 text-[11px] font-bold text-zinc-500 hover:bg-zinc-100"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </form>
                ) : (
                  <div className="flex flex-wrap gap-1.5 mt-3">
                    {c.status !== "validated" && c.status !== "published" && (
                      <button
                        type="button"
                        onClick={() => handleChangeStatus(c, "validated")}
                        className="rounded-lg bg-copper-100 px-2.5 py-1 text-[11px] font-bold text-copper-700 hover:bg-copper-200 flex items-center gap-1"
                      >
                        <Palette className="h-3 w-3 mr-1" />
                        1. Valider
                      </button>
                    )}
                    {c.status !== "published" && c.status !== "archived" && (
                      <button
                        type="button"
                        onClick={() => handleChangeStatus(c, "published")}
                        className="rounded-lg bg-emeraldBrand-700 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emeraldBrand-800 flex items-center gap-1"
                      >
                        2. Publier
                      </button>
                    )}
                    {c.status !== "archived" && (
                      <button
                        type="button"
                        onClick={() => handleChangeStatus(c, "archived")}
                        className="rounded-lg bg-red-50 px-2.5 py-1 text-[11px] font-bold text-red-700 border border-red-100 hover:bg-red-100 flex items-center gap-1"
                      >
                        Archiver
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setEditingId(c.id)}
                      className="rounded-lg bg-zinc-100 px-2.5 py-1 text-[11px] font-bold text-zinc-700 hover:bg-zinc-200"
                    >
                      <Save className="h-3 w-3 mr-1" />
                      Modifier
                    </button>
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
