"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  RefreshCw,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { getDict } from "@/lib/i18n";
import { formatDynamicYear, useCurrentYear } from "@/lib/year";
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
  } = useStore();
  const t = getDict(locale);
  const year = useCurrentYear();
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
      {/* Warm Editorial African Hero — inspiré de chancelleamoussou.com */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#FFF4EE] via-[#FDF0E7] to-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-72 -top-56 hidden size-[58rem] rounded-full bg-[#FBE6D8]/60 lg:block"
        />

        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 pb-32 pt-10 sm:px-6 sm:pb-36 sm:pt-14 lg:grid-cols-[1.08fr_0.92fr] lg:pb-44 lg:pt-16">
          <div className="max-w-xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-semibold text-copper-700 shadow-[0_10px_28px_-10px_rgba(45,25,15,0.16)]">
              <span className="h-2 w-2 rounded-full bg-copper-600" />
              <span>
                {formatDynamicYear(
                  locale === "fr" ? settings.heroBadgeFr : t.hero.badge,
                  year
                )}
              </span>
            </div>

            <h1 className="mt-6 font-display text-3xl font-bold leading-[1.08] tracking-tight text-zinc-950 sm:text-5xl lg:text-[3.35rem]">
              {formatDynamicYear(
                locale === "fr" ? settings.heroTitleFr : t.hero.title,
                year
              )}
            </h1>

            <p className="mt-5 max-w-lg text-sm leading-relaxed text-zinc-600 sm:text-base">
              {formatDynamicYear(
                locale === "fr" ? settings.heroSubtitleFr : t.hero.subtitle,
                year
              )}
            </p>

            <div className="mt-8 grid grid-cols-2 gap-3 sm:mt-10 sm:flex sm:flex-wrap sm:gap-4">
              <Link
                href="/catalogue"
                className="btn-primary h-12 px-4 text-xs sm:h-14 sm:px-8 sm:text-[15px]"
              >
                {t.hero.ctaCatalog}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/produit/tee-shirt-oversize-kafue-heavy"
                className="btn-secondary h-12 px-4 text-xs sm:h-14 sm:px-8 sm:text-[15px]"
              >
                {locale === "fr" ? "Configurer le Kafue 260g" : "Configure Kafue 260g"}
              </Link>
            </div>

            <a
              href="#decouvrir"
              className="mt-12 hidden items-center gap-2 text-xs font-medium text-zinc-500 transition-colors hover:text-copper-600 lg:inline-flex"
            >
              <ArrowDown className="h-4 w-4 animate-bounce text-copper-600" />
              {locale === "fr" ? "Défiler pour explorer" : "Scroll to explore"}
            </a>
          </div>

          {/* Médaillon circulaire signature */}
          <div className="relative mx-auto aspect-square w-[82%] max-w-[440px] sm:w-full">
            <div
              aria-hidden="true"
              className="absolute -inset-[9%] rounded-full border border-copper-500/15 sm:-inset-[13%]"
            />
            <div
              aria-hidden="true"
              className="absolute -inset-[4%] rounded-full border border-white"
            />
            <div
              aria-hidden="true"
              className="absolute inset-[8%] translate-y-6 rounded-full bg-copper-500/25 blur-3xl"
            />
            <div className="relative h-full w-full rounded-full bg-gradient-to-br from-[#F7D7C4] via-copper-500 to-[#4E2311] p-2.5 shadow-[0_38px_76px_-28px_rgba(148,72,31,0.5)] sm:p-3">
              <div className="relative h-full w-full overflow-hidden rounded-full bg-[#FBEAE0]">
                <img
                  src="/images/hero-zambia.jpg"
                  alt={`ZAMBIA STORE Collection ${year}`}
                  loading="eager"
                  width="1200"
                  height="800"
                  className="h-full w-full object-cover object-center"
                />
              </div>
            </div>
            <span
              aria-hidden="true"
              className="absolute -right-4 top-1/2 h-2.5 w-2.5 rounded-full bg-copper-600 sm:-right-8 sm:h-3 sm:w-3"
            />
            <span
              aria-hidden="true"
              className="absolute left-4 top-3 h-2 w-2 rounded-full bg-copper-500/60"
            />
          </div>
        </div>
      </section>

      {/* Bandeau dégradé superposé (Chiffres & Engagements Afrique) */}
      <section id="decouvrir" className="relative z-10 mx-auto -mt-20 max-w-7xl px-4 sm:-mt-24 sm:px-6">
        <div className="relative overflow-hidden rounded-[28px] bg-gradient-to-r from-copper-600 via-[#9C4720] to-[#3B190E] px-4 py-6 text-white shadow-[0_28px_60px_-24px_rgba(148,72,31,0.65)] sm:rounded-[34px] sm:px-8 sm:py-9 lg:px-12">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-white/10"
          />
          <dl className="relative grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4 lg:gap-6">
            {[
              {
                val: "50 000 FCFA+",
                label: locale === "fr" ? "Livraison offerte" : "Free shipping",
              },
              {
                val: "260 g/m²",
                label: locale === "fr" ? "Coton africain lourd" : "Heavyweight cotton",
              },
              {
                val: "Mobile Money",
                label: locale === "fr" ? "MTN · Moov · Orange · Celtiis" : "MTN · Moov · Orange · Celtiis",
              },
              {
                val: "30 jours",
                label: locale === "fr" ? "Satisfait ou remboursé" : "Money-back guarantee",
              },
            ].map((stat) => (
              <div
                key={stat.val}
                className="min-w-0 rounded-3xl bg-white/15 px-3 py-4 text-center backdrop-blur transition duration-300 hover:-translate-y-1 hover:bg-white/25 sm:px-4 sm:py-5"
              >
                <dd className="text-lg font-bold tracking-tight sm:text-2xl lg:text-[26px]">
                  {stat.val}
                </dd>
                <dt className="mt-1 text-[11px] text-white/85 sm:text-xs">
                  {stat.label}
                </dt>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Visual Category Cards */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="flex items-end justify-between gap-4">
          <h2 className="font-display text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">
            {locale === "fr" ? (
              <>
                Explorer par <span className="text-copper-600">coupe</span>
              </>
            ) : (
              "Shop by Fit"
            )}
          </h2>
          <Link
            href="/catalogue"
            className="text-xs font-semibold text-copper-600 hover:underline"
          >
            {t.home.viewAll}
          </Link>
        </div>

        <div className="mt-7 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/catalogue?category=${cat.id}`}
              className="group relative aspect-[4/5] overflow-hidden rounded-3xl bg-[#FDF3EC] shadow-[0_18px_40px_-18px_rgba(45,25,15,0.22)] ring-1 ring-copper-500/10"
            >
              <img
                src={settings.categoryImages?.[cat.id] || cat.img}
                alt={locale === "fr" ? cat.labelFr : cat.labelEn}
                className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#3B190E]/85 via-[#3B190E]/15 to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 text-white">
                <p className="font-display text-sm font-bold sm:text-base">
                  {locale === "fr" ? cat.labelFr : cat.labelEn}
                </p>
                <p className="text-[11px] text-[#FCEBE1]/90">
                  {locale === "fr" ? cat.subFr : cat.subEn}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured / Bestsellers Grid */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">
              {t.home.collectionsTitle}
            </h2>
            <p className="mt-1 text-sm text-zinc-600">{t.home.collectionsSub}</p>
          </div>
          <Link href="/catalogue" className="btn-secondary py-2 text-xs">
            {t.home.viewAll}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {loadingCatalog ? (
          <div className="mt-8 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="aspect-[4/5] animate-pulse rounded-3xl bg-[#F6E9E0]" />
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

      {/* Validated Design Rotation — Section éditoriale chaleureuse */}
      <section className="mt-12 border-y border-copper-500/10 bg-gradient-to-b from-[#FDF3EC] to-[#FFF9F5] py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-[11px] font-semibold text-copper-700 shadow-xs">
                <span className="h-1.5 w-1.5 rounded-full bg-copper-600" />
                Print on Demand • Sélection dynamique
              </span>
              <h2 className="mt-3 font-display text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">
                {t.home.designsTitle}
              </h2>
              <p className="mt-1 max-w-2xl text-sm text-zinc-600">{t.home.designsSub}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setRotationOffset((n) => n + 1)}
                className="btn-secondary py-2 text-xs"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                {t.home.refreshSelection}
              </button>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-zinc-500">{t.home.prefLabel}</span>
            <button
              type="button"
              onClick={() => setPreferredCategory(null)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                preferredCategory === null
                  ? "bg-copper-600 text-white shadow-sm"
                  : "bg-white text-zinc-700 ring-1 ring-copper-500/15 hover:text-copper-700"
              }`}
            >
              {t.home.prefNone}
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setPreferredCategory(cat.id)}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                  preferredCategory === cat.id
                    ? "bg-copper-600 text-white shadow-sm"
                    : "bg-white text-zinc-700 ring-1 ring-copper-500/15 hover:text-copper-700"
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
                className="rounded-3xl border border-white bg-white p-3.5 text-zinc-950 shadow-[0_18px_44px_-18px_rgba(45,25,15,0.12)]"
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
          <div className="flex items-end justify-between gap-4 border-b border-copper-500/15 pb-4">
            <h2 className="font-display text-2xl font-bold tracking-tight text-zinc-950">
              {locale === "fr" ? (
                <>
                  Le Journal <span className="text-copper-600">ZAMBIA</span>
                </>
              ) : (
                "The ZAMBIA Journal"
              )}
            </h2>
            <Link
              href="/blog"
              className="text-xs font-semibold text-copper-600 transition hover:underline"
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
              const coverSrc =
                post.coverImage || coverMap[post.category] || "/images/hero-zambia.jpg";
              return (
                <Link
                  key={post.id}
                  href={`/blog/${post.slug}`}
                  className="group flex flex-col rounded-3xl border border-white bg-white p-4 shadow-[0_18px_44px_-18px_rgba(45,25,15,0.12)] ring-1 ring-copper-500/10 transition duration-300 hover:-translate-y-1"
                >
                  <div className="relative aspect-[16/10] overflow-hidden rounded-2xl bg-[#FDF3EC]">
                    <img
                      src={coverSrc}
                      alt={content.title}
                      className="h-full w-full object-cover object-center transition duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="mt-4 flex items-center gap-2 text-[11px]">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FDF3EC] px-2.5 py-0.5 font-semibold capitalize text-copper-700">
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: post.coverAccent }}
                      />
                      {post.category}
                    </span>
                    <span className="text-zinc-300">·</span>
                    <span className="text-zinc-500">{post.readingTimeMin} min</span>
                  </div>
                  <h3 className="mt-2 font-display text-base font-bold leading-snug text-zinc-950 transition group-hover:text-copper-600">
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
