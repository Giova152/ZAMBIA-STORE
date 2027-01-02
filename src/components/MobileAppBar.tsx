"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, PackageSearch, ShoppingBag, Store, UserRound } from "lucide-react";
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
      className="fixed inset-x-0 bottom-0 z-30 border-t border-copper-500/15 bg-[#FFF9F5]/95 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-10px_28px_-14px_rgba(45,25,15,0.18)] backdrop-blur-xl lg:hidden"
    >
      <div className="grid grid-cols-5 items-center">
        <Link
          href="/"
          className={`flex flex-col items-center justify-center gap-0.5 rounded-2xl py-1.5 text-[10px] font-semibold transition active:scale-95 ${
            isHome ? "text-copper-600" : "text-zinc-500"
          }`}
        >
          <Home className="h-5 w-5" strokeWidth={1.9} />
          <span>{t.nav.home}</span>
        </Link>

        <Link
          href="/catalogue"
          className={`flex flex-col items-center justify-center gap-0.5 rounded-2xl py-1.5 text-[10px] font-semibold transition active:scale-95 ${
            isShop ? "text-copper-600" : "text-zinc-500"
          }`}
        >
          <Store className="h-5 w-5" strokeWidth={1.9} />
          <span>{t.nav.catalog}</span>
        </Link>

        <button
          type="button"
          onClick={() => setCartDrawerOpen(true)}
          className="relative flex flex-col items-center justify-center gap-0.5 rounded-2xl py-1.5 text-[10px] font-semibold text-copper-700 transition active:scale-95"
        >
          <span className="relative -mt-1.5 flex h-9 w-9 items-center justify-center rounded-full bg-copper-600 text-white shadow-[0_8px_20px_-6px_rgba(181,98,53,0.65)]">
            <ShoppingBag className="h-4 w-4" strokeWidth={2} />
            {cartCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-obsidian-950 px-1 text-[9px] font-extrabold text-white ring-2 ring-[#FFF9F5]">
                {cartCount}
              </span>
            )}
          </span>
          <span>{t.nav.cart}</span>
        </button>

        <Link
          href="/suivi"
          className={`flex flex-col items-center justify-center gap-0.5 rounded-2xl py-1.5 text-[10px] font-semibold transition active:scale-95 ${
            isTrack ? "text-copper-600" : "text-zinc-500"
          }`}
        >
          <PackageSearch className="h-5 w-5" strokeWidth={1.9} />
          <span>{t.nav.track}</span>
        </Link>

        <Link
          href="/compte"
          className={`flex flex-col items-center justify-center gap-0.5 rounded-2xl py-1.5 text-[10px] font-semibold transition active:scale-95 ${
            isAccount ? "text-copper-600" : "text-zinc-500"
          }`}
        >
          <UserRound className="h-5 w-5" strokeWidth={1.9} />
          <span>{t.nav.account}</span>
        </Link>
      </div>
    </nav>
  );
}
