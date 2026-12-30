"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useStore } from "@/context/StoreContext";
import { getDict } from "@/lib/i18n";
import { useCurrentYear } from "@/lib/year";
import { BrandLogo } from "@/components/BrandLogo";
import {
  MastercardBadge,
  MobileMoneyBadge,
  VisaBadge,
} from "@/components/PaymentIcons";
import {
  FacebookIcon,
  InstagramIcon,
  TikTokIcon,
  WhatsAppIcon,
  XBrandIcon,
} from "@/components/SocialIcons";

export function Footer() {
  const pathname = usePathname();
  const { locale, settings } = useStore();
  const year = useCurrentYear();
  const t = getDict(locale);

  if (pathname?.startsWith("/zsadmin")) {
    return null;
  }

  const socials = [
    { href: settings.socialInstagram, label: "Instagram", icon: InstagramIcon },
    { href: settings.socialFacebook, label: "Facebook", icon: FacebookIcon },
    { href: settings.socialTiktok, label: "TikTok", icon: TikTokIcon },
    { href: settings.socialWhatsapp, label: "WhatsApp", icon: WhatsAppIcon },
    { href: settings.socialX, label: "X", icon: XBrandIcon },
  ].filter((s) => Boolean(s.href && s.href.trim().length > 0));

  return (
    <footer className="bg-atelier-dark mt-16 border-t border-white/10 pb-20 text-sand-100 lg:pb-0">
      <div className="mx-auto flex max-w-7xl flex-col justify-between gap-10 px-4 py-12 sm:px-6 md:flex-row md:items-start">
        {/* Brand & Real Payment Icons */}
        <div className="max-w-sm">
          <Link href="/" className="inline-flex items-center transition hover:opacity-85">
            <BrandLogo storeName={settings.storeName} variant="light" />
          </Link>
          <p className="mt-3 text-xs leading-relaxed text-zinc-400">
            {locale === "fr"
              ? "Tee-shirts d'atelier, coupes oversize 260 g/m² et personnalisation sur-mesure."
              : locale === "es"
              ? "Camisetas de taller, cortes oversize 260 g/m² y personalización a medida."
              : locale === "pt"
              ? "T-shirts de atelier, cortes oversize 260 g/m² e personalização sob medida."
              : "Atelier-grade t-shirts, 260 gsm heavyweight oversize fits, and bespoke customization."}
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <VisaBadge />
            <MastercardBadge />
            <MobileMoneyBadge />
          </div>

          {socials.length > 0 && (
            <div className="mt-5 flex items-center gap-2.5">
              {socials.map((item) => {
                const Icon = item.icon;
                return (
                  <a
                    key={item.label}
                    href={item.href}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={item.label}
                    title={item.label}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/5 text-zinc-300 transition hover:border-white/40 hover:bg-white/15 hover:text-white"
                  >
                    <Icon className="h-4 w-4" />
                  </a>
                );
              })}
            </div>
          )}
        </div>

        {/* 2 Clean Essential Columns (no link bloat) */}
        <div className="grid grid-cols-2 gap-10 sm:gap-16">
          <div>
            <h3 className="text-[11px] font-extrabold uppercase tracking-widest text-copper-500">
              {t.nav.catalog}
            </h3>
            <ul className="mt-3 space-y-2.5 text-sm text-zinc-300">
              <li>
                <Link href="/catalogue" className="transition hover:text-white">
                  {t.nav.catalog}
                </Link>
              </li>
              <li>
                <Link href="/blog" className="transition hover:text-white">
                  {t.nav.blog}
                </Link>
              </li>
              <li>
                <Link href="/suivi" className="transition hover:text-white">
                  {t.nav.track}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-[11px] font-extrabold uppercase tracking-widest text-copper-500">
              {locale === "fr" ? "Aide & Légal" : "Help & Legal"}
            </h3>
            <ul className="mt-3 space-y-2.5 text-sm text-zinc-300">
              <li>
                <Link href="/sav" className="transition hover:text-white">
                  {t.nav.sav}
                </Link>
              </li>
              <li>
                <Link href="/legal#livraison" className="transition hover:text-white">
                  {locale === "fr" ? "Livraison & Retours" : "Shipping & Returns"}
                </Link>
              </li>
              <li>
                <Link href="/legal#confidentialite" className="transition hover:text-white">
                  {locale === "fr" ? "Confidentialité" : "Privacy"}
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10 px-4 py-4">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 text-[11px] text-zinc-500 sm:flex-row sm:px-6">
          <span>© {year} ZAMBIA STORE. Tous droits réservés.</span>
          <span>
            {locale === "fr"
              ? "Paiement sécurisé • Aucune donnée bancaire stockée"
              : "Secure checkout • No card data stored"}
          </span>
        </div>
      </div>
    </footer>
  );
}
