"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  Palette,
  ShoppingCart,
  MessageSquare,
  Star,
  BookOpen,
  Settings,
  ClipboardList,
  LogOut,
  ExternalLink,
  ShieldCheck,
  Menu,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { AdminLogin } from "./AdminLogin";
import { AdminUIProvider } from "./AdminUIProvider";
import {
  canAccessAdminTab,
  resolveAdminTab,
  STAFF_ROLE_LABELS,
} from "@/lib/admin-roles";
import type { AdminTabId } from "@/lib/admin-roles";
import type { StaffRole } from "@/types/store";

interface AdminUser {
  id: string;
  email: string;
  fullName: string;
  role: StaffRole;
}

interface AdminLayoutProps {
  children: React.ReactNode;
}

interface AdminSessionContextValue {
  user: AdminUser;
  role: StaffRole;
  activeTab: AdminTabId;
}

const AdminSessionContext = createContext<AdminSessionContextValue | null>(null);

export function useAdminSession(): AdminSessionContextValue | null {
  return useContext(AdminSessionContext);
}

const ADMIN_NAV: Array<{
  id: AdminTabId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "dashboard", label: "Tableau de bord", icon: LayoutDashboard },
  { id: "products", label: "Produits & Stocks", icon: Package },
  { id: "colors", label: "Couleurs", icon: Palette },
  { id: "orders", label: "Commandes", icon: ShoppingCart },
  { id: "tickets", label: "SAV", icon: MessageSquare },
  { id: "reviews", label: "Avis clients", icon: Star },
  { id: "content", label: "Blog & Social", icon: BookOpen },
  { id: "settings", label: "Paramètres", icon: Settings },
  { id: "audit", label: "Utilisateurs & Audit", icon: ClipboardList },
];

export function AdminLayout({ children }: AdminLayoutProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    const checkSession = async () => {
      try {
        const res = await fetch("/api/auth/admin", { cache: "no-store" });
        if (res.ok) {
          const json = await res.json();
          if (json.authenticated && json.user) {
            setAdminUser(json.user);
          }
        }
      } catch {
        // Ignore network errors
      } finally {
        setCheckingSession(false);
      }
    };
    checkSession();
  }, []);

  const isAuthorized = Boolean(adminUser);
  const role = adminUser?.role;
  const activeTab: AdminTabId = role
    ? resolveAdminTab(role, searchParams.get("tab"))
    : "dashboard";
  const visibleNav = role
    ? ADMIN_NAV.filter((item) => canAccessAdminTab(role, item.id))
    : [];
  const currentNavItem =
    visibleNav.find((n) => n.id === activeTab) || visibleNav[0];

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/admin", { method: "DELETE" });
    } catch {
      // Ignore
    }
    setAdminUser(null);
    router.push("/zsadmin");
  };

  const handleTabChange = (tabId: AdminTabId) => {
    if (role && !canAccessAdminTab(role, tabId)) return;
    router.push(`/zsadmin?tab=${tabId}`);
    setSidebarOpen(false);
  };

  if (checkingSession) {
    return (
      <div className="font-admin flex min-h-screen flex-col items-center justify-center bg-zinc-50">
        <div className="flex flex-col items-center gap-3">
          <ShieldCheck className="h-7 w-7 text-zinc-900" />
          <p className="text-sm text-zinc-500">Vérification de la session…</p>
        </div>
      </div>
    );
  }

  if (!isAuthorized) {
    return (
      <div className="font-admin flex min-h-screen flex-col items-center justify-center bg-zinc-50 px-4">
        <AdminLogin onLogin={setAdminUser} />
      </div>
    );
  }

  if (!adminUser) return null;

  return (
    <AdminSessionContext.Provider
      value={{ user: adminUser, role: adminUser.role, activeTab }}
    >
    <AdminUIProvider>
    <div className="font-admin flex h-screen h-[100dvh] overflow-hidden bg-[#F7F7F8]">
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-20 bg-zinc-950/40 backdrop-blur-xs lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-30 flex w-60 shrink-0 flex-col border-r border-zinc-200 bg-white transition-transform duration-200 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        } lg:static lg:translate-x-0`}
      >
        {/* Logo */}
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-zinc-100 px-5">
          <BrandLogo storeName="ZAMBIA" variant="dark" compact />
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-950 lg:hidden"
            aria-label="Fermer le menu"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation */}
        <div className="flex-1 overflow-y-auto px-3 py-4">
          <p className="mb-2 px-2.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-400">
            Gestion
          </p>
          <nav className="space-y-0.5">
            {visibleNav.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleTabChange(item.id)}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition ${
                    isActive
                      ? "bg-zinc-950 text-white"
                      : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950"
                  }`}
                >
                  <item.icon className="h-4 w-4 shrink-0 stroke-[1.85]" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="mt-6 border-t border-zinc-100 pt-4">
            <Link
              href="/"
              target="_blank"
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-950"
            >
              <ExternalLink className="h-4 w-4 shrink-0 stroke-[1.85]" />
              <span>Voir la boutique</span>
            </Link>
          </div>
        </div>

        {/* User footer + Logout */}
        <div className="shrink-0 border-t border-zinc-100 p-3">
          <div className="mb-2 flex items-center gap-2.5 px-2">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-zinc-950 text-xs font-bold text-white">
              {(adminUser?.fullName || "A").charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-zinc-950">
                {adminUser?.fullName || "Administrateur"}
              </p>
              <p className="truncate text-[11px] text-zinc-500">
                {adminUser?.email || ""}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs font-semibold text-zinc-700 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Déconnexion</span>
          </button>
        </div>
      </aside>

      {/* Main Content (NO lg:ml-64 since sidebar is lg:static!) */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="flex h-16 shrink-0 items-center justify-between border-b border-zinc-200 bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen((o) => !o)}
              className="rounded-lg p-1.5 text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950 lg:hidden"
              aria-label="Ouvrir le menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="font-display text-base font-bold text-zinc-950 sm:text-lg">
              {currentNavItem?.label || "Administration"}
            </h1>
          </div>

          <span className="inline-flex items-center rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-[11px] font-semibold capitalize text-zinc-700">
            {STAFF_ROLE_LABELS[adminUser.role]}
          </span>
        </header>

        <main className="flex-1 overflow-y-auto px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-6xl">{children}</div>
        </main>
      </div>
    </div>
    </AdminUIProvider>
    </AdminSessionContext.Provider>
  );
}
