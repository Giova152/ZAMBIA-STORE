"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Globe, Heart, Menu, ShoppingBag, User, X } from "lucide-react";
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

  const navLinks = [
    { href: "/catalogue", label: t.nav.catalog },
    { href: "/catalogue?category=oversize", label: t.nav.oversize },
    { href: "/blog", label: t.nav.blog },
    { href: "/sav", label: t.nav.sav },
  ];

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href.split("?")[0];

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-200/70 bg-white/85 backdrop-blur-xl">
      {/* Fine minimalist announcement strip */}
      <div className="bg-zinc-950 px-4 py-1.5 text-center text-[10px] font-medium tracking-[0.16em] text-zinc-200 uppercase">
        <span className="sm:hidden">{t.nav.announcementShort}</span>
        <span className="hidden sm:inline">
          {locale === "fr" ? settings.announcementFr : settings.announcementEn || t.nav.announcement}
        </span>
      </div>

      {/* Main luxury header bar */}
      <div className="mx-auto grid h-14 max-w-7xl grid-cols-[1fr_auto_1fr] items-center px-4 sm:h-16 sm:px-6">
        {/* Left: Mobile menu toggle OR Desktop wordmark */}
        <div className="flex items-center lg:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="inline-flex h-10 w-10 items-center justify-center text-zinc-950 transition hover:opacity-60"
            aria-label="Menu"
          >
            {mobileOpen ? <X className="h-5 w-5 stroke-[1.75]" /> : <Menu className="h-5 w-5 stroke-[1.75]" />}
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
          <div className="hidden sm:flex items-center">
            <MusicPlayer />
          </div>

          {/* Subtle language selector with real Globe icon */}
          <div className="hidden items-center gap-1 text-zinc-600 transition hover:text-zinc-950 sm:flex">
            <Globe className="h-4 w-4 stroke-[1.75]" />
            <select
              value={locale}
              onChange={(e) => setLocale(e.target.value as Locale)}
              aria-label="Langue"
              className="cursor-pointer bg-transparent text-[11px] font-semibold uppercase tracking-[0.14em] focus:outline-none"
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

      {/* Sleek Mobile Slide-down Menu */}
      {mobileOpen && (
        <div className="border-t border-zinc-200/80 bg-white/95 px-5 pb-6 pt-4 backdrop-blur-xl lg:hidden">
          <div className="flex flex-col divide-y divide-zinc-100">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="flex min-h-[46px] items-center text-xs font-semibold uppercase tracking-[0.18em] text-zinc-900 transition hover:text-copper-600"
              >
                {link.label}
              </Link>
            ))}
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-zinc-200 pt-4">
            <MusicPlayer />
            <div className="flex items-center gap-3">
              {SUPPORTED_LOCALES.map((l) => (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => setLocale(l.code)}
                  className={`text-xs font-semibold uppercase tracking-wider transition ${
                    locale === l.code
                      ? "border-b border-zinc-950 text-zinc-950"
                      : "text-zinc-400 hover:text-zinc-900"
                  }`}
                >
                  {l.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
