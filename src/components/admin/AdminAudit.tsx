"use client";

import React, { useCallback, useEffect, useState } from "react";
import { ClipboardList, Users, Search, ShieldCheck } from "lucide-react";

interface AuditLogRow {
  id: string;
  userEmail: string;
  userRole: string;
  action: string;
  detail: string;
  createdAt: string;
}

interface AdminUserRow {
  id: string;
  fullName: string;
  email: string;
  role: "admin" | "content_manager";
  createdAt: string;
}

export function AdminAudit() {
  const [logs, setLogs] = useState<AuditLogRow[]>([]);
  const [users, setUsers] = useState<AdminUserRow[]>([
    {
      id: "usr-admin-1",
      fullName: "Administrateur ZAMBIA STORE",
      email: "admin@zambia-store.com",
      role: "admin",
      createdAt: "2026-11-01",
    },
    {
      id: "usr-editor-1",
      fullName: "Gestionnaire de contenu",
      email: "contenu@zambia-store.com",
      role: "content_manager",
      createdAt: "2026-11-05",
    },
  ]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("logs");
  const [query, setQuery] = useState("");

  const fetchLogs = useCallback(async () => {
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
      }
    } catch {
      // Ignorer
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const filteredLogs = logs.filter((l) => {
    const q = query.toLowerCase();
    return (
      l.userEmail.toLowerCase().includes(q) ||
      l.action.toLowerCase().includes(q) ||
      l.detail.toLowerCase().includes(q)
    );
  });

  const roleConfig: Record<string, { bg: string; text: string }> = {
    admin: { bg: "bg-red-50", text: "text-red-700" },
    content_manager: { bg: "bg-copper-50", text: "text-copper-700" },
  };

  if (loading) {
    return (
      <div className="font-admin flex flex-col items-center justify-center py-20 text-center">
        <p className="text-sm text-zinc-600">Chargement de l'audit…</p>
      </div>
    );
  }

  return (
    <div className="font-admin space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-zinc-950">
            Utilisateurs & Audit
          </h2>
          <p className="text-sm text-zinc-500">
            Consultez le journal d'audit et gérez les accès back-office.
          </p>
        </div>
        <div className="relative flex-1 lg:w-64">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher dans l'audit…"
            className="input-field pl-9"
          />
        </div>
      </div>

      {/* Onglets */}
      <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar border-b border-zinc-200 mb-2">
        {["logs", "users"].map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition border-b-2 ${
              activeTab === tab
                ? "border-zinc-950 text-zinc-900"
                : "border-transparent text-zinc-500 hover:text-zinc-700"
            }`}
          >
            {tab === "logs" ? "Journal d'audit" : "Utilisateurs"}
          </button>
        ))}
      </div>

      {activeTab === "logs" && (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse divide-y divide-zinc-200">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-50">
                <th className="px-4 py-3 text-[10px] font-bold uppercase text-zinc-500">
                  Date
                </th>
                <th className="px-4 py-3 text-[10px] font-bold uppercase text-zinc-500">
                  Utilisateur
                </th>
                <th className="px-4 py-3 text-[10px] font-bold uppercase text-zinc-500">
                  Rôle
                </th>
                <th className="px-4 py-3 text-[10px] font-bold uppercase text-zinc-500">
                  Action
                </th>
                <th className="px-4 py-3 text-[10px] font-bold uppercase text-zinc-500">
                  Détail
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-sm text-zinc-500">
                    Aucune activité enregistrée.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((l) => (
                  <tr key={l.id} className="hover:bg-zinc-50 transition">
                    <td className="px-4 py-3">
                      <p className="text-zinc-600 text-xs">
                        {new Date(l.createdAt).toLocaleString("fr-FR", {
                          day: "2-digit",
                          month: "2-digit",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-zinc-900">{l.userEmail}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${roleConfig[l.userRole]?.bg ?? "bg-zinc-100"} ${roleConfig[l.userRole]?.text ?? "text-zinc-600"}`}
                      >
                        {l.userRole}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-bold text-zinc-900 text-xs">{l.action}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-zinc-600 text-xs truncate max-w-xs">{l.detail}</p>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === "users" && (
        <div className="space-y-3">
          {users.map((u) => (
            <div
              key={u.id}
              className="card-surface p-4 sm:p-5 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-zinc-950 font-display text-sm font-bold text-white">
                  {u.fullName.charAt(0)}
                </div>
                <div>
                  <p className="font-bold text-zinc-950">{u.fullName}</p>
                  <p className="text-[11px] text-zinc-500">{u.email}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-bold ${roleConfig[u.role]?.bg ?? "bg-zinc-100"} ${roleConfig[u.role]?.text ?? "text-zinc-600"}`}
                >
                  {u.role}
                </span>
                <span className="text-[11px] text-zinc-400">{u.createdAt}</span>
              </div>
            </div>
          ))}
          {users.length === 0 && (
            <div className="card-surface p-8 text-center">
              <p className="text-sm text-zinc-500">Aucun utilisateur.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
