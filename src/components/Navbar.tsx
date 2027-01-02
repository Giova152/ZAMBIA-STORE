"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  Globe,
  Headphones,
  Heart,
  Menu,
  Package,
  Shirt,
  ShoppingBag,
  User,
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
    { href: "/catalogue", label: t.nav.catalog, icon: Shirt },
    { href: "/catalogue?category=oversize", label: t.nav.oversize, icon: ShoppingBag },
    { href: "/blog", label: t.nav.blog, icon: BookOpen },
    { href: "/sav", label: t.nav.sav, icon: Headphones },
  ];

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href.split("?")[0];

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-copper-500/10 bg-[#FFF9F5]/85 backdrop-blur-xl">
        {/* Fine warm announcement strip */}
        <div className="bg-[#3B190E] px-4 py-1.5 text-center text-[10px] font-medium tracking-[0.16em] text-[#FCEBE1] uppercase">
          <span className="sm:hidden">{t.nav.announcementShort}</span>
          <span className="hidden sm:inline">
            {locale === "fr" ? settings.announcementFr : settings.announcementEn || t.nav.announcement}
          </span>
        </div>

        {/* Main luxury header bar */}
        <div className="mx-auto grid h-14 max-w-7xl grid-cols-[1fr_auto_1fr] items-center px-4 sm:h-16 sm:px-6">
          {/* Left: Mobile menu toggle */}
          <div className="flex items-center lg:hidden">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-zinc-950 transition hover:bg-zinc-100"
              aria-label="Ouvrir le menu"
            >
              <Menu className="h-5 w-5 stroke-[1.75]" />
            </button>
          </div>

          {/* Brand Logo (Centered on mobile, Left on desktop) */}
          <Link
            href="/"
            className="justify-self-center transition hover:opacity-80 lg:justify-self-start"
          >
            <BrandLogo storeName={settings.storeName} variant="dark" compact />
          </Link>

          {/* Center Desktop Navigation — airy, borderless, hairline underline on active */}
          <nav aria-label="Navigation principale" className="hidden items-center gap-8 lg:flex">
            {navLinks.map((link) => {
              const active = isActive(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`relative py-1 text-[11px] font-semibold uppercase tracking-[0.18em] transition ${
                    active ? "text-zinc-950" : "text-zinc-500 hover:text-zinc-950"
                  }`}
                >
                  {link.label}
                  {active && (
                    <span className="absolute inset-x-0 -bottom-0.5 h-[1.5px] bg-zinc-950" />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Right Minimalist Actions (borderless, crisp luxury icons) */}
          <div className="flex items-center justify-end gap-3 sm:gap-4">
            <div className="hidden items-center sm:flex">
              <MusicPlayer />
            </div>

            {/* Subtle language selector with real Globe icon */}
            <div className="hidden items-center gap-1 text-zinc-600 transition hover:text-zinc-950 sm:flex">
              <Globe className="h-4 w-4 stroke-[1.75]" />
              <select
                value={locale}
                onChange={(e) => setLocale(e.target.value as Locale)}
                aria-label="Langue"
                className="cursor-pointer bg-transparent py-1 pl-0.5 pr-6 text-[11px] font-semibold uppercase tracking-[0.14em] focus:outline-none"
                style={{ backgroundPosition: "right 0.15rem center" }}
              >
                {SUPPORTED_LOCALES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.label}
                  </option>
                ))}
              </select>
            </div>

            <Link
              href="/compte#favoris"
              className="relative hidden text-zinc-800 transition hover:text-copper-600 md:inline-flex"
              aria-label={t.nav.favorites}
            >
              <Heart className="h-[18px] w-[18px] stroke-[1.75]" />
              {favorites.length > 0 && (
                <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-copper-600 px-1 text-[9px] font-bold text-white ring-2 ring-white">
                  {favorites.length}
                </span>
              )}
            </Link>

            <Link
              href="/compte"
              className="inline-flex items-center gap-1.5 text-zinc-800 transition hover:text-copper-600"
              aria-label={t.nav.account}
              title={currentUser ? currentUser.fullName : t.nav.account}
            >
              <User className="h-[18px] w-[18px] stroke-[1.75]" />
            </Link>

            <button
              type="button"
              onClick={() => setCartDrawerOpen(true)}
              className="relative inline-flex items-center text-zinc-950 transition hover:text-copper-600"
              aria-label={t.nav.cart}
            >
              <ShoppingBag className="h-[18px] w-[18px] stroke-[1.75]" />
              {cartCount > 0 && (
                <span className="absolute -right-2 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-zinc-950 px-1 text-[9px] font-bold text-white ring-2 ring-white">
                  {cartCount}
                </span>
              )}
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
                  <User className="h-4 w-4 shrink-0 stroke-[1.75]" />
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
