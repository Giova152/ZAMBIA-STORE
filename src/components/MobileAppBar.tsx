"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, PackageSearch, ShoppingBag, Store, User } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { getDict } from "@/lib/i18n";

/**
 * Barre de navigation mobile façon application native (iOS / Android) :
 * Accueil • Vestiaire • Panier (badge temps réel) • Suivi • Compte
 */
export function MobileAppBar() {
  const pathname = usePathname();
  const { locale, cartCount, setCartDrawerOpen } = useStore();
  const t = getDict(locale);

  if (
    pathname.startsWith("/produit/") ||
    pathname.startsWith("/zsadmin") ||
    pathname.startsWith("/commande")
  ) {
    return null;
  }

  const isHome = pathname === "/";
  const isShop = pathname.startsWith("/catalogue");
  const isTrack = pathname.startsWith("/suivi");
  const isAccount = pathname.startsWith("/compte");

  return (
    <nav
      aria-label="Navigation mobile application"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-zinc-200/90 bg-white/95 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-10px_28px_-12px_rgba(0,0,0,0.18)] backdrop-blur-xl lg:hidden"
    >
      <div className="grid grid-cols-5 items-center">
        <Link
          href="/"
          className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-bold transition active:scale-95 ${
            isHome ? "text-zinc-950" : "text-zinc-400"
          }`}
        >
          <Home className={`h-5 w-5 ${isHome ? "text-copper-600" : ""}`} />
          <span>{t.nav.home}</span>
        </Link>

        <Link
          href="/catalogue"
          className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-bold transition active:scale-95 ${
            isShop ? "text-zinc-950" : "text-zinc-400"
          }`}
        >
          <Store className={`h-5 w-5 ${isShop ? "text-copper-600" : ""}`} />
          <span>{t.nav.catalog}</span>
        </Link>

        <button
          type="button"
          onClick={() => setCartDrawerOpen(true)}
          className="relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-bold text-zinc-950 transition active:scale-95"
        >
          <span className="relative flex h-8 w-8 -mt-1 items-center justify-center rounded-full bg-zinc-950 text-white shadow-md">
            <ShoppingBag className="h-4 w-4" />
            {cartCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-copper-500 px-1 text-[9px] font-extrabold text-white">
                {cartCount}
              </span>
            )}
          </span>
          <span>{t.nav.cart}</span>
        </button>

        <Link
          href="/suivi"
          className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-bold transition active:scale-95 ${
            isTrack ? "text-zinc-950" : "text-zinc-400"
          }`}
        >
          <PackageSearch className={`h-5 w-5 ${isTrack ? "text-copper-600" : ""}`} />
          <span>{t.nav.track}</span>
        </Link>

        <Link
          href="/compte"
          className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-bold transition active:scale-95 ${
            isAccount ? "text-zinc-950" : "text-zinc-400"
          }`}
        >
          <User className={`h-5 w-5 ${isAccount ? "text-copper-600" : ""}`} />
          <span>{t.nav.account}</span>
        </Link>
      </div>
    </nav>
  );
}
