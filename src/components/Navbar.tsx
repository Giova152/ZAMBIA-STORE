"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  ChevronDown,
  Globe,
  Headphones,
  Heart,
  Menu,
  Package,
  Shirt,
  ShoppingBag,
  UserRound,
  X,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { getDict, SUPPORTED_LOCALES } from "@/lib/i18n";
import { Locale } from "@/types/store";
import { MusicPlayer } from "@/components/MusicPlayer";
import { BrandLogo } from "@/components/BrandLogo";

export function Navbar() {
  const pathname = usePathname();
  const { locale, setLocale, settings, cartCount, setCartDrawerOpen, favorites, currentUser } =
    useStore();
  const t = getDict(locale);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [pagesOpen, setPagesOpen] = useState(false);

  // Bloquer le défilement de la page quand le tiroir mobile est ouvert
  useEffect(() => {
    if (!mobileOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobileOpen]);

  // Fermer automatiquement lors d'un changement de page
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  if (pathname?.startsWith("/zsadmin")) {
    return null;
  }

  const navLinks = [
    { href: "/", label: locale === "fr" ? "Accueil" : "Home", icon: Shirt },
    { href: "/catalogue", label: t.nav.catalog, icon: Shirt },
    { href: "/catalogue?category=oversize", label: t.nav.oversize, icon: ShoppingBag },
    { href: "/blog", label: t.nav.blog, icon: BookOpen },
    { href: "/sav", label: t.nav.sav, icon: Headphones },
  ];

  const pagesLinks = [
    { href: "/blog", label: locale === "fr" ? "Journal" : "Journal" },
    { href: "/suivi", label: locale === "fr" ? "Suivi commande" : "Track order" },
    { href: "/sav", label: locale === "fr" ? "SAV & FAQ" : "Support & FAQ" },
    { href: "/compte#favoris", label: t.nav.favorites },
  ];

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href.split("?")[0];

  return (
    <>
      <header className="sticky top-0 z-40 bg-white/85 shadow-[0_8px_30px_-20px_rgba(29,29,39,0.35)] backdrop-blur-xl transition-[background-color,box-shadow,backdrop-filter] duration-300">
        <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:h-[84px] lg:gap-6">
          {/* Brand Logo */}
          <Link
            href="/"
            aria-label={`${settings.storeName} — accueil`}
            className="group inline-flex shrink-0 items-center transition hover:opacity-85"
          >
            <BrandLogo storeName={settings.storeName} variant="dark" compact />
          </Link>

          {/* Desktop Navigation & Right Pill Actions */}
          <nav
            aria-label="Menu principal"
            className="hidden flex-1 items-center justify-between gap-8 pl-12 lg:flex"
          >
            <ul className="flex items-center gap-1">
              <li>
                <Link
                  href="/"
                  aria-current={isActive("/") ? "page" : undefined}
                  className={`px-3 py-2 text-[13px] transition-colors ${
                    isActive("/")
                      ? "font-semibold text-copper-600"
                      : "font-medium text-zinc-600 hover:text-zinc-950"
                  }`}
                >
                  {locale === "fr" ? "Accueil" : "Home"}
                </Link>
              </li>
              <li>
                <Link
                  href="/catalogue"
                  aria-current={isActive("/catalogue") ? "page" : undefined}
                  className={`px-3 py-2 text-[13px] transition-colors ${
                    isActive("/catalogue")
                      ? "font-semibold text-copper-600"
                      : "font-medium text-zinc-600 hover:text-zinc-950"
                  }`}
                >
                  {t.nav.catalog}
                </Link>
              </li>
              <li>
                <Link
                  href="/catalogue?category=oversize"
                  className="px-3 py-2 text-[13px] font-medium text-zinc-600 transition-colors hover:text-zinc-950"
                >
                  {t.nav.oversize}
                </Link>
              </li>
              <li
                className="relative"
                onMouseEnter={() => setPagesOpen(true)}
                onMouseLeave={() => setPagesOpen(false)}
              >
                <button
                  type="button"
                  aria-expanded={pagesOpen}
                  aria-haspopup="true"
                  onClick={() => setPagesOpen((v) => !v)}
                  className="flex items-center gap-1 px-3 py-2 text-[13px] font-medium text-zinc-600 transition-colors hover:text-zinc-950"
                >
                  Pages
                  <ChevronDown
                    className={`size-4 transition-transform ${pagesOpen ? "rotate-180" : ""}`}
                    aria-hidden="true"
                  />
                </button>
                <ul
                  className={`absolute left-1/2 top-full mt-2 w-52 -translate-x-1/2 rounded-3xl bg-white p-2 shadow-[0_18px_44px_-18px_rgba(45,25,15,0.22)] ring-1 ring-copper-500/10 transition-all duration-200 ${
                    pagesOpen
                      ? "visible translate-y-0 opacity-100"
                      : "invisible -translate-y-1 opacity-0"
                  }`}
                >
                  {pagesLinks.map((sub) => (
                    <li key={sub.href}>
                      <Link
                        href={sub.href}
                        onClick={() => setPagesOpen(false)}
                        className="block rounded-2xl px-4 py-2.5 text-[13px] font-medium text-zinc-700 transition-colors hover:bg-[#FDF3EC] hover:text-copper-600"
                      >
                        {sub.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </li>
              <li>
                <Link
                  href="/sav"
                  aria-current={isActive("/sav") ? "page" : undefined}
                  className={`px-3 py-2 text-[13px] transition-colors ${
                    isActive("/sav")
                      ? "font-semibold text-copper-600"
                      : "font-medium text-zinc-600 hover:text-zinc-950"
                  }`}
                >
                  Contact
                </Link>
              </li>
            </ul>

            <div className="flex items-center gap-2.5">
              <MusicPlayer />

              <div className="flex items-center gap-1 rounded-full bg-white px-2.5 py-1.5 text-zinc-600 shadow-[0_8px_24px_-10px_rgba(45,25,15,0.18)] ring-1 ring-black/5">
                <Globe className="size-3.5" />
                <select
                  value={locale}
                  onChange={(e) => setLocale(e.target.value as Locale)}
                  aria-label="Langue"
                  className="cursor-pointer bg-transparent pr-4 text-[12px] font-semibold text-zinc-800 focus:outline-none"
                  style={{ backgroundPosition: "right 0 center" }}
                >
                  {SUPPORTED_LOCALES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.label}
                    </option>
                  ))}
                </select>
              </div>

              <Link
                href="/compte"
                aria-label={currentUser ? currentUser.fullName : "Mon espace · Se connecter"}
                title={currentUser ? currentUser.fullName : "Mon espace · Se connecter"}
                className="relative grid size-10 shrink-0 place-items-center rounded-full bg-white text-zinc-950 shadow-[0_8px_24px_-10px_rgba(45,25,15,0.22)] ring-1 ring-black/5 transition hover:text-copper-600"
              >
                <UserRound className="size-[17px]" aria-hidden="true" />
                {favorites.length > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-copper-600 px-1 text-[9px] font-bold text-white">
                    {favorites.length}
                  </span>
                )}
              </Link>

              <button
                type="button"
                onClick={() => setCartDrawerOpen(true)}
                aria-label={t.nav.cart}
                className="relative inline-flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-white px-4 text-[13px] font-semibold text-copper-600 shadow-[0_8px_24px_-10px_rgba(45,25,15,0.22)] ring-1 ring-black/5 transition duration-300 hover:-translate-y-0.5 hover:text-copper-700 active:scale-[0.97]"
              >
                <ShoppingBag className="size-[17px]" strokeWidth={1.9} aria-hidden="true" />
                <span>{locale === "fr" ? "Panier" : "Cart"}</span>
                {cartCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-copper-600 px-1 text-[10px] font-bold text-white ring-2 ring-white">
                    {cartCount}
                  </span>
                )}
              </button>

              <Link
                href="/catalogue"
                className="inline-flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-copper-600 px-5 text-[13px] font-semibold text-white shadow-[0_12px_28px_-10px_rgba(181,98,53,0.65)] transition duration-300 hover:-translate-y-0.5 hover:bg-copper-700 active:scale-[0.97]"
              >
                {locale === "fr" ? "Commander" : "Order"}
              </Link>
            </div>
          </nav>

          {/* Mobile Right Pill Actions */}
          <div className="flex items-center gap-1.5 lg:hidden">
            <Link
              href="/compte"
              aria-label={currentUser ? currentUser.fullName : "Mon espace · Se connecter"}
              title={currentUser ? currentUser.fullName : "Mon espace · Se connecter"}
              className="relative grid size-10 shrink-0 place-items-center rounded-full bg-white text-zinc-950 shadow-[0_8px_24px_-10px_rgba(45,25,15,0.22)] ring-1 ring-black/5 transition hover:text-copper-600"
            >
              <UserRound className="size-[17px]" aria-hidden="true" />
            </Link>

            <button
              type="button"
              onClick={() => setCartDrawerOpen(true)}
              aria-label={t.nav.cart}
              className="relative grid size-10 place-items-center rounded-full bg-white text-copper-600 shadow-[0_8px_24px_-10px_rgba(45,25,15,0.22)] ring-1 ring-black/5 transition active:scale-95"
            >
              <ShoppingBag className="size-[17px]" strokeWidth={1.9} aria-hidden="true" />
              {cartCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-copper-600 px-1 text-[9px] font-bold text-white ring-2 ring-white">
                  {cartCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Ouvrir le menu"
              aria-expanded={mobileOpen}
              className="grid size-10 place-items-center rounded-full bg-copper-600 text-white shadow-[0_12px_28px_-10px_rgba(181,98,53,0.65)]"
            >
              <Menu className="size-[18px]" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Native-App Full-Height Mobile Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation mobile"
        >
          {/* Dimmed backdrop */}
          <button
            type="button"
            aria-label="Fermer le menu"
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 bg-zinc-950/55 backdrop-blur-xs transition-opacity"
          />

          {/* Left Slide-Over Panel */}
          <aside className="relative z-10 flex h-full w-[84%] max-w-xs flex-col bg-white shadow-2xl">
            {/* Drawer Header */}
            <div className="flex h-16 items-center justify-between border-b border-zinc-100 px-5">
              <BrandLogo storeName={settings.storeName} variant="dark" compact />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-100 text-zinc-700 transition hover:bg-zinc-200"
                aria-label="Fermer"
              >
                <X className="h-4 w-4 stroke-[2]" />
              </button>
            </div>

            {/* Primary Links */}
            <nav className="flex-1 overflow-y-auto px-4 py-5">
              <p className="px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-400">
                {locale === "fr" ? "Boutique" : "Store"}
              </p>
              <div className="mt-2 space-y-1">
                {navLinks.map((link) => {
                  const Icon = link.icon;
                  const active = isActive(link.href);
                  return (
                    <Link
                      key={link.href}
                      href={link.href}
                      onClick={() => setMobileOpen(false)}
                      className={`flex min-h-[46px] items-center gap-3 rounded-xl px-3.5 text-xs font-semibold uppercase tracking-[0.14em] transition ${
                        active
                          ? "bg-zinc-950 text-white"
                          : "text-zinc-800 hover:bg-zinc-100"
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0 stroke-[1.75]" />
                      <span>{link.label}</span>
                    </Link>
                  );
                })}
              </div>

              <p className="mt-6 px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-400">
                {locale === "fr" ? "Espace client" : "Account"}
              </p>
              <div className="mt-2 space-y-1">
                <Link
                  href="/suivi"
                  onClick={() => setMobileOpen(false)}
                  className={`flex min-h-[44px] items-center gap-3 rounded-xl px-3.5 text-xs font-medium transition ${
                    pathname === "/suivi"
                      ? "bg-zinc-950 text-white"
                      : "text-zinc-700 hover:bg-zinc-100"
                  }`}
                >
                  <Package className="h-4 w-4 shrink-0 stroke-[1.75]" />
                  <span>{locale === "fr" ? "Suivi de commande" : "Track order"}</span>
                </Link>
                <Link
                  href="/compte#favoris"
                  onClick={() => setMobileOpen(false)}
                  className="flex min-h-[44px] items-center justify-between rounded-xl px-3.5 text-xs font-medium text-zinc-700 transition hover:bg-zinc-100"
                >
                  <span className="flex items-center gap-3">
                    <Heart className="h-4 w-4 shrink-0 stroke-[1.75]" />
                    <span>{t.nav.favorites}</span>
                  </span>
                  {favorites.length > 0 && (
                    <span className="rounded-full bg-copper-100 px-2 py-0.5 text-[10px] font-bold text-copper-700">
                      {favorites.length}
                    </span>
                  )}
                </Link>
                <Link
                  href="/compte"
                  onClick={() => setMobileOpen(false)}
                  className={`flex min-h-[44px] items-center gap-3 rounded-xl px-3.5 text-xs font-medium transition ${
                    pathname === "/compte"
                      ? "bg-zinc-950 text-white"
                      : "text-zinc-700 hover:bg-zinc-100"
                  }`}
                >
                  <UserRound className="h-4 w-4 shrink-0 stroke-[1.75]" />
                  <span className="truncate">
                    {currentUser ? currentUser.fullName : t.nav.account}
                  </span>
                </Link>
              </div>
            </nav>

            {/* Drawer Footer: Ambient Music + Language Switcher */}
            <div className="space-y-3 border-t border-zinc-100 bg-zinc-50/90 px-5 py-4">
              {settings.musicEnabled && (
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-zinc-600">
                    {locale === "fr" ? "Ambiance musicale" : "Ambient audio"}
                  </span>
                  <MusicPlayer placement="up" />
                </div>
              )}

              <div className="grid grid-cols-4 gap-1 rounded-xl border border-zinc-200 bg-white p-1">
                {SUPPORTED_LOCALES.map((l) => (
                  <button
                    key={l.code}
                    type="button"
                    onClick={() => setLocale(l.code)}
                    className={`rounded-lg py-1.5 text-[11px] font-bold uppercase transition ${
                      locale === l.code
                        ? "bg-zinc-950 text-white"
                        : "text-zinc-500 hover:text-zinc-900"
                    }`}
                  >
                    {l.label}
                  </button>
                ))}
              </div>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
