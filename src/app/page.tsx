"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  RefreshCw,
  RotateCcw,
  Scissors,
  ShieldCheck,
  Star,
  Trash2,
  Truck,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { getDict } from "@/lib/i18n";
import { ProductCategory } from "@/types/store";
import { ProductCard } from "@/components/ProductCard";

export default function HomePage() {
  const {
    locale,
    settings,
    products,
    posts,
    loadingCatalog,
    preferredCategory,
    setPreferredCategory,
    clearPreferences,
  } = useStore();
  const t = getDict(locale);
  const [rotationOffset, setRotationOffset] = useState(0);

  // Print on Demand (Section 5.7): propose de nouveaux designs validés à chaque chargement de page
  useEffect(() => {
    setRotationOffset(Math.floor(Math.random() * 6));
  }, []);

  const featuredProducts = useMemo(
    () => products.filter((p) => p.featured || p.isNew).slice(0, 4),
    [products]
  );

  const recommendedDesigns = useMemo(() => {
    const validated = products.filter((p) => p.validatedDesign);
    const pool = preferredCategory
      ? validated.filter((p) => p.category === preferredCategory)
      : validated;
    const source = pool.length > 0 ? pool : validated;
    if (source.length === 0) return [];
    const rotated = [
      ...source.slice(rotationOffset % source.length),
      ...source.slice(0, rotationOffset % source.length),
    ];
    return rotated.slice(0, 3);
  }, [products, preferredCategory, rotationOffset]);

  const categories: Array<{
    id: ProductCategory;
    labelFr: string;
    labelEn: string;
    subFr: string;
    subEn: string;
    img: string;
  }> = [
    {
      id: "classique",
      labelFr: "Tee-shirts Classiques",
      labelEn: "Classic Tees",
      subFr: "Coton bio 195–210 g/m²",
      subEn: "195–210 gsm organic cotton",
      img: "/images/tee-lusaka-black.jpg",
    },
    {
      id: "oversize",
      labelFr: "Oversize Heavy 260g",
      labelEn: "Heavy Oversize 260g",
      subFr: "Épaules tombantes • Boxy fit",
      subEn: "Dropped shoulders • Boxy fit",
      img: "/images/tee-kafue-emerald.jpg",
    },
    {
      id: "polo",
      labelFr: "Polos Atelier",
      labelEn: "Atelier Polos",
      subFr: "Maille piquée 230 g/m²",
      subEn: "230 gsm piqué knit",
      img: "/images/polo-atelier-navy.jpg",
    },
    {
      id: "capsule",
      labelFr: "Éditions Capsule",
      labelEn: "Capsule Editions",
      subFr: "Flocage dos & séries limitées",
      subEn: "Back prints & limited runs",
      img: "/images/tee-copper-classic.jpg",
    },
  ];

  return (
    <div>
      {/* Full-Bleed Editorial Hero */}
      <section className="relative overflow-hidden bg-zinc-950 text-white">
        <div className="absolute inset-0">
          <img
            src="/images/hero-zambia.jpg"
            alt="ZAMBIA STORE Collection 2026"
            loading="eager"
            width="1200"
            height="800"
            className="h-full w-full object-cover object-center opacity-70"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-zinc-950/90 via-zinc-950/60 to-transparent" />
        </div>

        <div className="relative mx-auto flex min-h-[430px] max-w-7xl items-end px-4 pb-14 pt-12 sm:min-h-0 sm:items-center sm:px-6 sm:py-24 lg:py-28">
          <div className="w-full max-w-xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-white backdrop-blur-md sm:text-[11px]">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
              4.9/5 • {locale === "fr" ? settings.heroBadgeFr : t.hero.badge}
            </div>

            <h1 className="mt-4 font-display text-3xl font-bold uppercase leading-[1.05] tracking-tight sm:mt-5 sm:text-5xl lg:text-6xl">
              {locale === "fr" ? settings.heroTitleFr : t.hero.title}
            </h1>

            <p className="mt-3 text-sm leading-relaxed text-zinc-200 sm:mt-4 sm:text-base">
              {locale === "fr" ? settings.heroSubtitleFr : t.hero.subtitle}
            </p>

            <div className="mt-6 flex flex-col gap-2.5 sm:mt-8 sm:flex-row sm:flex-wrap sm:gap-3">
              <Link
                href="/produit/tee-shirt-oversize-kafue-heavy"
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-white px-6 py-3 text-xs font-extrabold uppercase tracking-wide text-zinc-950 transition active:scale-[0.98] hover:bg-copper-500 hover:text-white sm:text-sm"
              >
                {locale === "fr" ? "Configurer le Kafue 260g" : "Configure Kafue 260g"}
              </Link>
              <Link
                href="/catalogue"
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-white/30 bg-white/10 px-6 py-3 text-xs font-bold uppercase tracking-wide text-white backdrop-blur-sm transition active:scale-[0.98] hover:bg-white hover:text-zinc-950 sm:text-sm"
              >
                {t.hero.ctaCatalog}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Architectural Trust Strip */}
      <section className="relative z-10 mx-auto -mt-6 max-w-7xl px-4 sm:px-6">
        <div className="grid grid-cols-2 overflow-hidden rounded-2xl border border-zinc-200/80 bg-white/95 shadow-[0_12px_36px_-18px_rgba(0,0,0,0.16)] backdrop-blur-md lg:grid-cols-4 lg:divide-x lg:divide-zinc-100">
          {[
            {
              icon: Truck,
              title: locale === "fr" ? "Livraison offerte dès 80 €" : "Free shipping €80+",
              sub: locale === "fr" ? "Suivi inclus sur chaque colis" : "Tracking on every parcel",
            },
            {
              icon: Scissors,
              title: locale === "fr" ? "Flocage sur-mesure" : "Custom atelier print",
              sub: locale === "fr" ? "Nom, numéro & écusson" : "Name, number & patch",
            },
            {
              icon: RotateCcw,
              title: locale === "fr" ? "Échanges sous 14 jours" : "14-day exchanges",
              sub: locale === "fr" ? "Service client réactif" : "Dedicated support team",
            },
            {
              icon: ShieldCheck,
              title: locale === "fr" ? "Paiement sécurisé" : "Secure checkout",
              sub: locale === "fr" ? "Carte, Mobile Money & virement" : "Card, Mobile Money & transfer",
            },
          ].map((item, idx) => (
            <div
              key={item.title}
              className={`flex items-center gap-3.5 px-4 py-4 sm:px-6 sm:py-5 ${
                idx < 2 ? "border-b border-zinc-100 lg:border-b-0" : ""
              } ${idx % 2 === 0 ? "border-r border-zinc-100 lg:border-r-0" : ""}`}
            >
              <item.icon className="h-5 w-5 shrink-0 stroke-[1.6] text-copper-600" />
              <div className="min-w-0 leading-tight">
                <p className="truncate text-xs font-semibold text-zinc-950">{item.title}</p>
                <p className="mt-0.5 truncate text-[11px] text-zinc-500">{item.sub}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Visual Category Cards */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="flex items-end justify-between gap-4">
          <h2 className="font-display text-2xl font-bold uppercase tracking-tight text-zinc-950 sm:text-3xl">
            {locale === "fr" ? "Explorer par coupe" : "Shop by Fit"}
          </h2>
          <Link
            href="/catalogue"
            className="text-xs font-bold uppercase tracking-wider text-copper-600 hover:underline"
          >
            {t.home.viewAll}
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/catalogue?category=${cat.id}`}
              className="group relative aspect-[4/5] overflow-hidden rounded-2xl bg-[#F4F4F5]"
            >
              <img
                src={cat.img}
                alt={locale === "fr" ? cat.labelFr : cat.labelEn}
                className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/80 via-zinc-950/15 to-transparent" />
              <div className="absolute bottom-3 left-3 right-3 text-white">
                <p className="font-display text-sm font-bold uppercase sm:text-base">
                  {locale === "fr" ? cat.labelFr : cat.labelEn}
                </p>
                <p className="text-[11px] text-zinc-200">
                  {locale === "fr" ? cat.subFr : cat.subEn}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured / Bestsellers Grid */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold uppercase tracking-tight text-zinc-950 sm:text-3xl">
              {t.home.collectionsTitle}
            </h2>
            <p className="mt-1 text-sm text-zinc-500">{t.home.collectionsSub}</p>
          </div>
          <Link href="/catalogue" className="btn-secondary py-2 text-xs">
            {t.home.viewAll}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {loadingCatalog ? (
          <div className="mt-8 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="aspect-[4/5] animate-pulse rounded-2xl bg-zinc-100" />
            ))}
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
            {featuredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* Validated Design Rotation on Realistic Dark Architectural Backdrop */}
      <section className="bg-atelier-dark mt-12 border-y border-white/10 py-16 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <span className="inline-block rounded-full border border-copper-500/40 bg-copper-500/15 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-copper-100">
                Print on Demand • Sélection dynamique
              </span>
              <h2 className="mt-3 font-display text-2xl font-bold uppercase tracking-tight text-white sm:text-3xl">
                {t.home.designsTitle}
              </h2>
              <p className="mt-1 max-w-2xl text-sm text-zinc-300">{t.home.designsSub}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setRotationOffset((n) => n + 1)}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-xs font-bold text-white backdrop-blur-md transition hover:bg-white hover:text-zinc-950"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                {t.home.refreshSelection}
              </button>
              {preferredCategory && (
                <button
                  type="button"
                  onClick={clearPreferences}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-red-400/40 bg-red-500/20 px-3.5 py-2 text-xs font-bold text-red-200 hover:bg-red-500/30"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {t.home.clearPrefs}
                </button>
              )}
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-zinc-400">{t.home.prefLabel}</span>
            <button
              type="button"
              onClick={() => setPreferredCategory(null)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                preferredCategory === null
                  ? "bg-white text-zinc-950"
                  : "bg-white/10 text-zinc-200 ring-1 ring-white/15 hover:bg-white/20"
              }`}
            >
              {t.home.prefNone}
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setPreferredCategory(cat.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  preferredCategory === cat.id
                    ? "bg-copper-500 text-white"
                    : "bg-white/10 text-zinc-200 ring-1 ring-white/15 hover:bg-white/20"
                }`}
              >
                {locale === "fr" ? cat.labelFr : cat.labelEn}
              </button>
            ))}
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-3">
            {recommendedDesigns.map((product) => (
              <div
                key={product.id}
                className="rounded-2xl border border-white/15 bg-white/95 p-3 text-zinc-950 shadow-[0_20px_50px_-15px_rgba(0,0,0,0.6)] backdrop-blur-md"
              >
                <ProductCard product={product} />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Journal Preview — Editorial Magazine Layout */}
      {posts.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
          <div className="flex items-end justify-between gap-4 border-b border-zinc-200/80 pb-4">
            <h2 className="font-display text-2xl font-bold uppercase tracking-tight text-zinc-950">
              {locale === "fr" ? "Le Journal ZAMBIA" : "The ZAMBIA Journal"}
            </h2>
            <Link
              href="/blog"
              className="text-xs font-semibold uppercase tracking-[0.14em] text-zinc-600 transition hover:text-zinc-950 hover:underline"
            >
              {locale === "fr" ? "Tous les articles" : "All articles"}
            </Link>
          </div>
          <div className="mt-7 grid gap-6 md:grid-cols-3">
            {posts.slice(0, 3).map((post) => {
              const content = locale === "fr" ? post.fr : post.en;
              const coverMap: Record<string, string> = {
                classique: "/images/tee-lusaka-black.jpg",
                oversize: "/images/tee-kafue-emerald.jpg",
                entretien: "/images/tee-copper-classic.jpg",
                atelier: "/images/polo-atelier-navy.jpg",
              };
              const coverSrc = coverMap[post.category] || "/images/hero-zambia.jpg";
              return (
                <Link
                  key={post.id}
                  href={`/blog/${post.slug}`}
                  className="group flex flex-col"
                >
                  <div className="relative aspect-[16/10] overflow-hidden rounded-2xl bg-[#F4F4F5] ring-1 ring-black/5">
                    <img
                      src={coverSrc}
                      alt={content.title}
                      className="h-full w-full object-cover object-center transition duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="mt-3.5 flex items-center gap-2 text-[11px]">
                    <span className="inline-flex items-center gap-1.5 font-semibold uppercase tracking-[0.12em] text-zinc-900">
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: post.coverAccent }}
                      />
                      {post.category}
                    </span>
                    <span className="text-zinc-300">·</span>
                    <span className="text-zinc-500">{post.readingTimeMin} min</span>
                  </div>
                  <h3 className="mt-1.5 font-display text-base font-bold leading-snug text-zinc-950 transition group-hover:text-copper-600">
                    {content.title}
                  </h3>
                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-zinc-600">
                    {content.excerpt}
                  </p>
                </Link>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
