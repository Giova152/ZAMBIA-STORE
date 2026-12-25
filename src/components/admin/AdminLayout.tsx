"use client";

import React, { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  Palette,
  ShoppingCart,
  MessageSquare,
  BookOpen,
  Settings,
  ClipboardList,
  LogOut,
  ShieldCheck,
  Menu,
  X,
} from "lucide-react";
import { AdminLogin } from "./AdminLogin";

/**
 * Police de l'interface admin — pile système optimisée pour la lisibilité.
 * Remplacez par la police exacte de ads-afrik.com une fois son nom connu :
 *   import { NomPolice } from "next/font/google";
 *   const adminFont = NomPolice({ subsets: ["latin"], variable: "--font-admin" });
 * puis appliquez `className={`${adminFont.variable} font-sans`}` sur les conteneurs.
 */

interface AdminUser {
  id: string;
  email: string;
  fullName: string;
  role: "admin" | "content_manager";
}

interface AdminLayoutProps {
  children: React.ReactNode;
}

const ADMIN_NAV = [
  { id: "dashboard", label: "Tableau de bord", icon: LayoutDashboard, adminOnly: true },
  { id: "products", label: "Produits & Stocks", icon: Package, adminOnly: true },
  { id: "colors", label: "Couleurs", icon: Palette, adminOnly: true },
  { id: "orders", label: "Commandes", icon: ShoppingCart, adminOnly: true },
  { id: "tickets", label: "SAV", icon: MessageSquare, adminOnly: true },
  { id: "content", label: "Blog & Social", icon: BookOpen, adminOnly: false },
  { id: "settings", label: "Paramètres Boutique", icon: Settings, adminOnly: true },
  { id: "audit", label: "Utilisateurs & Audit", icon: ClipboardList, adminOnly: true },
];

export function AdminLayout({ children }: AdminLayoutProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Vérifier la session admin au montage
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
        // Ignorer les erreurs réseau en silence
      } finally {
        setCheckingSession(false);
      }
    };
    checkSession();
  }, []);

  const isAdmin = adminUser?.role === "admin";
  const isAuthorized = Boolean(adminUser);
  const activeTab = searchParams.get("tab") || "dashboard";
  const visibleNav = ADMIN_NAV.filter((item) => isAdmin || !item.adminOnly);

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/admin", { method: "DELETE" });
    } catch {
      // Ignorer
    }
    setAdminUser(null);
    router.push("/zsadmin");
  };

  const handleTabChange = (tabId: string) => {
    router.push(`/admin?tab=${tabId}`);
    setSidebarOpen(false);
  };

  // Si en cours de vérification, afficher un loader centré
  if (checkingSession) {
    return (
      <div className="font-admin flex h-screen flex-col items-center justify-center bg-zinc-50">
        <div className="flex flex-col items-center gap-3">
          <ShieldCheck className="h-8 w-8 text-emeraldBrand-700" />
          <p className="text-sm text-zinc-600">Vérification de la session sécurisée…</p>
        </div>
      </div>
    );
  }

  // Si non authentifié, afficher le formulaire de connexion
  if (!isAuthorized) {
    return (
      <div className="font-admin flex h-screen flex-col items-center justify-center bg-zinc-50 px-4">
        <AdminLogin onLogin={setAdminUser} />
      </div>
    );
  }

  return (
    <div className="font-admin flex h-screen bg-zinc-50">
      {/* Sidebar mobile backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-20 bg-black/40 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed left-0 top-0 h-full w-64 bg-white border-r border-zinc-200 z-30 flex flex-col transition-transform duration-300 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        } lg:relative lg:translate-x-0 lg:static lg:w-64`}
      >
        <div className="flex items-center justify-between h-16 border-b border-zinc-200 px-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-emeraldBrand-700" />
            <span className="font-display font-bold text-zinc-950 tracking-tight">ZAMBIA</span>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-2 text-zinc-500 hover:text-zinc-900"
            aria-label="Fermer le menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-1">
          <div className="px-3 mb-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 mb-2">
              Back-office
            </p>
            <p className="text-xs font-semibold text-zinc-900">
              {adminUser?.fullName || "Utilisateur"}
            </p>
            <p className="text-[10px] text-zinc-500">{adminUser?.email || ""}</p>
          </div>

          <nav className="space-y-0.5">
            {visibleNav.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleTabChange(item.id)}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-semibold transition ${
                    isActive
                      ? "bg-obsidian-900 text-white shadow-sm"
                      : "text-zinc-700 hover:bg-zinc-100 hover:text-zinc-900"
                  }`}
                >
                  <item.icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-zinc-200 p-3">
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-semibold text-red-600 bg-red-50 border border-red-100 transition hover:bg-red-100/80"
          >
            <LogOut className="h-4 w-4" />
            Déconnexion
          </button>
        </div>
      </aside>

      {/* Contenu principal */}
      <div className="flex-1 flex flex-col lg:ml-64">
        {/* Header */}
        <header className="h-16 border-b border-zinc-200 bg-white flex items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen((o) => !o)}
              className="lg:hidden p-2 text-zinc-500 hover:text-zinc-900"
              aria-label="Ouvrir le menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="font-display font-bold text-lg text-zinc-950">
              Administration ZAMBIA STORE
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden lg:flex flex-col items-end text-xs">
              <span className="font-medium text-zinc-900">{adminUser?.email || ""}</span>
              <span className="text-zinc-500 capitalize">{adminUser?.role || ""}</span>
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
