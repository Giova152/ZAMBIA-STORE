"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Eye,
  EyeOff,
  Loader2,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserX,
  X,
} from "lucide-react";
import { formatDate } from "@/lib/format";
import { useAdminUI } from "@/components/admin/AdminUIProvider";
import {
  STAFF_ROLE_DESCRIPTIONS,
  STAFF_ROLE_LABELS,
  STAFF_ROLE_SHORT_LABELS,
} from "@/lib/admin-roles";
import type { StaffRole } from "@/types/store";

interface AuditLogRow {
  id: string;
  userEmail: string;
  userRole: string;
  action: string;
  detail: string;
  createdAt: string;
}

interface StaffRow {
  id: string;
  fullName: string;
  email: string;
  role: StaffRole;
  active: boolean;
  createdAt: string;
  isOwner?: boolean;
}

export function AdminAudit() {
  const { toast, confirmAction } = useAdminUI();
  const [logs, setLogs] = useState<AuditLogRow[]>([]);
  const [staff, setStaff] = useState<StaffRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"users" | "logs">("users");
  const [query, setQuery] = useState("");

  // Ajout collaborateur
  const [showAddForm, setShowAddForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [newMember, setNewMember] = useState({
    fullName: "",
    email: "",
    password: "",
    role: "catalog_manager" as StaffRole,
  });

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin", { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        setLogs(
          (json.auditLogs || []).map((l: any) => ({
            id: String(l.id || ""),
            userEmail: String(l.actorEmail || l.userEmail || "système"),
            userRole: String(l.entityType || l.userRole || "admin"),
            action: String(l.action || ""),
            detail: String(l.details || l.detail || ""),
            createdAt: String(l.createdAt || ""),
          }))
        );
        setStaff(json.staff || []);
      }
    } catch {
      toast.error("Impossible de charger les données d'accès.");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const filteredLogs = logs.filter((l) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      l.userEmail.toLowerCase().includes(q) ||
      l.action.toLowerCase().includes(q) ||
      l.detail.toLowerCase().includes(q)
    );
  });

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create_staff",
          fullName: newMember.fullName.trim(),
          email: newMember.email.trim(),
          password: newMember.password,
          role: newMember.role,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        await fetchData();
        setShowAddForm(false);
        setNewMember({ fullName: "", email: "", password: "", role: "catalog_manager" });
        setShowPassword(false);
        toast.success(
          `Accès créé pour ${json.staffMember?.fullName || newMember.email}. Il peut se connecter immédiatement sur /zsadmin.`
        );
      } else {
        toast.error(json.error || "Impossible d'ajouter ce collaborateur.");
      }
    } catch {
      toast.error("Erreur réseau.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStaff = async (member: StaffRow) => {
    const nextActive = !member.active;
    const ok = await confirmAction({
      title: nextActive
        ? `Réactiver l'accès de ${member.fullName}`
        : `Suspendre l'accès de ${member.fullName}`,
      description: nextActive
        ? `${member.email} pourra à nouveau se connecter au back-office.`
        : `${member.email} ne pourra plus se connecter à /zsadmin.`,
      confirmLabel: nextActive ? "Réactiver" : "Suspendre",
      danger: !nextActive,
    });
    if (!ok) return;

    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "toggle_staff",
          staffId: member.id,
          active: nextActive,
        }),
      });
      if (res.ok) {
        await fetchData();
        toast.success(
          nextActive
            ? `Accès réactivé pour ${member.fullName}.`
            : `Accès suspendu pour ${member.fullName}.`
        );
      } else {
        const json = await res.json().catch(() => ({}));
        toast.error(json.error || "Impossible de modifier cet accès.");
      }
    } catch {
      toast.error("Erreur réseau.");
    }
  };

  const handleDeleteStaff = async (member: StaffRow) => {
    const ok = await confirmAction({
      title: `Supprimer l'accès de ${member.fullName}`,
      description: `${member.email} sera définitivement retiré de l'équipe d'administration.`,
      confirmLabel: "Supprimer",
      danger: true,
    });
    if (!ok) return;

    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "delete_staff", staffId: member.id }),
      });
      if (res.ok) {
        await fetchData();
        toast.success(`Accès de ${member.fullName} supprimé.`);
      } else {
        const json = await res.json().catch(() => ({}));
        toast.error(json.error || "Impossible de supprimer ce collaborateur.");
      }
    } catch {
      toast.error("Erreur réseau.");
    }
  };

  if (loading) {
    return (
      <div className="font-admin flex items-center justify-center py-20 text-sm text-zinc-500">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        Chargement de l&apos;équipe et de l&apos;audit…
      </div>
    );
  }

  return (
    <div className="font-admin space-y-6">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="font-display text-xl font-bold text-zinc-950">
            Utilisateurs &amp; Audit
          </h2>
          <p className="text-sm text-zinc-500">
            Ajoutez des collaborateurs avec un rôle limité (catalogue ou contenu) pour qu&apos;ils gèrent la boutique sans accéder à vos chiffres.
          </p>
        </div>

        {activeTab === "users" ? (
          <button
            type="button"
            onClick={() => setShowAddForm((v) => !v)}
            className="btn-primary min-h-0 h-10 px-4 text-xs uppercase tracking-wider"
          >
            {showAddForm ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
            {showAddForm ? "Fermer" : "Ajouter un collaborateur"}
          </button>
        ) : (
          <div className="relative flex-1 lg:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher dans l'audit…"
              className="input-field min-h-0 h-10 pl-9 text-xs"
            />
          </div>
        )}
      </div>

      {/* Onglets */}
      <div className="no-scrollbar flex gap-2 overflow-x-auto border-b border-zinc-200">
        <button
          type="button"
          onClick={() => setActiveTab("users")}
          className={`px-4 py-2.5 text-xs font-bold transition ${
            activeTab === "users"
              ? "border-b-2 border-zinc-950 text-zinc-950"
              : "text-zinc-500 hover:text-zinc-800"
          }`}
        >
          Équipe &amp; Accès ({staff.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("logs")}
          className={`px-4 py-2.5 text-xs font-bold transition ${
            activeTab === "logs"
              ? "border-b-2 border-zinc-950 text-zinc-950"
              : "text-zinc-500 hover:text-zinc-800"
          }`}
        >
          Journal d&apos;audit ({logs.length})
        </button>
      </div>

      {/* ONGLET ÉQUIPE */}
      {activeTab === "users" && (
        <div className="space-y-4">
          {showAddForm && (
            <form
              onSubmit={handleCreateStaff}
              className="rounded-xl border border-zinc-200 bg-white p-5 sm:p-6 space-y-4"
            >
              <div>
                <h3 className="text-sm font-bold text-zinc-950">
                  Ajouter un membre à l&apos;équipe
                </h3>
                <p className="mt-0.5 text-xs text-zinc-500">
                  Le membre pourra se connecter sur <span className="font-mono">/zsadmin</span> avec son e-mail et son mot de passe.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-zinc-800">
                    Nom complet *
                  </label>
                  <input
                    required
                    minLength={2}
                    type="text"
                    value={newMember.fullName}
                    onChange={(e) => setNewMember({ ...newMember, fullName: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-zinc-800">
                    Adresse e-mail *
                  </label>
                  <input
                    required
                    type="email"
                    value={newMember.email}
                    onChange={(e) => setNewMember({ ...newMember, email: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-zinc-800">
                    Mot de passe (8 car. min.) *
                  </label>
                  <div className="relative">
                    <input
                      required
                      minLength={8}
                      type={showPassword ? "text" : "password"}
                      value={newMember.password}
                      onChange={(e) => setNewMember({ ...newMember, password: e.target.value })}
                      className="input-field pr-11"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute inset-y-0 right-0 flex items-center px-3.5 text-zinc-500 hover:text-zinc-900"
                      aria-label={showPassword ? "Masquer" : "Afficher"}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-zinc-800">
                    Niveau d&apos;accès *
                  </label>
                  <select
                    value={newMember.role}
                    onChange={(e) =>
                      setNewMember({
                        ...newMember,
                        role: e.target.value as StaffRole,
                      })
                    }
                    className="input-field"
                  >
                    <option value="catalog_manager">
                      Gestionnaire catalogue (Produits, couleurs, stocks, avis)
                    </option>
                    <option value="order_manager">
                      Gestionnaire commandes &amp; SAV (Expédition, suivi, tickets)
                    </option>
                    <option value="content_manager">
                      Gestionnaire de contenu (Blog &amp; Réseaux sociaux)
                    </option>
                    <option value="admin">
                      Administrateur (accès complet, chiffres inclus)
                    </option>
                  </select>
                  <p
                    className={`mt-2 rounded-lg border px-3 py-2 text-[11px] leading-relaxed ${
                      newMember.role === "admin"
                        ? "border-amber-200 bg-amber-50 text-amber-800"
                        : "border-emerald-200 bg-emerald-50 text-emerald-800"
                    }`}
                  >
                    {STAFF_ROLE_DESCRIPTIONS[newMember.role]}
                  </p>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="rounded-xl border border-zinc-200 px-4 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary py-2 text-xs uppercase tracking-wider"
                >
                  {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Créer l&apos;accès
                </button>
              </div>
            </form>
          )}

          {/* Liste des membres */}
          <div className="space-y-3">
            {staff.map((member) => (
              <div
                key={member.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-zinc-200/90 bg-white p-4 sm:p-5"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-zinc-950 text-sm font-bold text-white">
                    {member.fullName.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-bold text-zinc-950">
                        {member.fullName}
                      </p>
                      {member.isOwner && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] font-bold text-zinc-700">
                          <ShieldCheck className="h-3 w-3" />
                          Propriétaire
                        </span>
                      )}
                      {!member.active && (
                        <span className="rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-bold text-red-700">
                          Suspendu
                        </span>
                      )}
                    </div>
                    <p className="truncate text-xs text-zinc-500">{member.email}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span
                    title={STAFF_ROLE_LABELS[member.role]}
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      member.role === "admin"
                        ? "bg-emerald-50 text-emerald-700"
                        : member.role === "catalog_manager"
                          ? "bg-copper-100 text-copper-700"
                          : member.role === "order_manager"
                            ? "bg-blue-50 text-blue-700"
                            : "bg-zinc-100 text-zinc-700"
                    }`}
                  >
                    {STAFF_ROLE_SHORT_LABELS[member.role]}
                  </span>

                  {!member.isOwner && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleToggleStaff(member)}
                        className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-50"
                      >
                        {member.active ? (
                          <>
                            <UserX className="h-3.5 w-3.5" />
                            Suspendre
                          </>
                        ) : (
                          <>
                            <UserCheck className="h-3.5 w-3.5 text-emerald-600" />
                            Réactiver
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteStaff(member)}
                        className="inline-flex items-center justify-center rounded-lg border border-red-200 bg-red-50 p-1.5 text-red-600 transition hover:bg-red-100"
                        aria-label="Supprimer l'accès"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ONGLET JOURNAL D'AUDIT */}
      {activeTab === "logs" && (
        <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white">
          <table className="w-full min-w-[680px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-50">
                <th className="px-4 py-3 text-[10px] font-bold uppercase text-zinc-500">Date</th>
                <th className="px-4 py-3 text-[10px] font-bold uppercase text-zinc-500">Acteur</th>
                <th className="px-4 py-3 text-[10px] font-bold uppercase text-zinc-500">Action</th>
                <th className="px-4 py-3 text-[10px] font-bold uppercase text-zinc-500">Détail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-xs text-zinc-500">
                    Aucune entrée dans le journal d&apos;audit.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((l) => (
                  <tr key={l.id} className="hover:bg-zinc-50/70">
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-zinc-500">
                      {formatDate(l.createdAt, "fr")}
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold text-zinc-900">
                      {l.userEmail}
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] font-semibold text-copper-700">
                      {l.action}
                    </td>
                    <td className="px-4 py-3 text-xs text-zinc-600">{l.detail}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
