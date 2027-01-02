"use client";

import React, { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { RotateCcw, Search, SlidersHorizontal, X } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { getDict } from "@/lib/i18n";
import { fcfaToCents } from "@/lib/format";

const MAX_CATALOG_PRICE_FCFA = 50000;

function formatFcfaExact(value: number) {
  return `${new Intl.NumberFormat("fr-FR").format(Math.round(value)).replace(/[\u00A0\u202F]/g, " ")} FCFA`;
}
import { GarmentSize, ProductCategory } from "@/types/store";
import { ProductCard } from "@/components/ProductCard";

function CatalogContent() {
  const searchParams = useSearchParams();
  const initialCat = (searchParams.get("category") as ProductCategory | null) || "all";

  const { locale, products, variants, colors, loadingCatalog } = useStore();
  const t = getDict(locale);

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>(initialCat);
  const [colorId, setColorId] = useState<string>("all");
  const [size, setSize] = useState<string>("all");
  const [material, setMaterial] = useState<string>("all");
  const [maxPriceFcfa, setMaxPriceFcfa] = useState<number>(MAX_CATALOG_PRICE_FCFA);
  const [sortBy, setSortBy] = useState<"newest" | "price_asc" | "price_desc">("newest");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const allMaterials = useMemo(() => {
    const set = new Set<string>();
    variants.forEach((v) => set.add(v.material));
    return Array.from(set);
  }, [variants]);

  const sizes: GarmentSize[] = ["XS", "S", "M", "L", "XL", "XXL", "XXXL"];

  const activeFiltersCount = [
    category !== "all",
    colorId !== "all",
    size !== "all",
    material !== "all",
    maxPriceFcfa < MAX_CATALOG_PRICE_FCFA,
    query.trim().length > 0,
  ].filter(Boolean).length;

  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase();

    const matched = products.filter((p) => {
      if (category !== "all" && p.category !== category) return false;
      if (q) {
        const hay =
          `${p.title} ${p.titleEn} ${p.subtitle} ${p.description} ${p.grammageGsm}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      const pVariants = variants.filter((v) => v.productId === p.id);
      if (colorId !== "all" && !pVariants.some((v) => v.colorId === colorId)) return false;
      if (size !== "all" && !pVariants.some((v) => v.size === size && v.stock > 0)) return false;
      if (material !== "all" && !pVariants.some((v) => v.material === material)) return false;

      const minPrice = pVariants.length
        ? Math.min(...pVariants.map((v) => v.priceCents))
        : p.basePriceCents;
      if (minPrice > fcfaToCents(maxPriceFcfa)) return false;

      return true;
    });

    const getMinPrice = (productId: string, fallback: number) => {
      const pv = variants.filter((v) => v.productId === productId);
      return pv.length ? Math.min(...pv.map((v) => v.priceCents)) : fallback;
    };

    return [...matched].sort((a, b) => {
      if (sortBy === "price_asc") {
        return getMinPrice(a.id, a.basePriceCents) - getMinPrice(b.id, b.basePriceCents);
      }
      if (sortBy === "price_desc") {
        return getMinPrice(b.id, b.basePriceCents) - getMinPrice(a.id, a.basePriceCents);
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [products, variants, query, category, colorId, size, material, maxPriceFcfa, sortBy]);

  const resetFilters = () => {
    setQuery("");
    setCategory("all");
    setColorId("all");
    setSize("all");
    setMaterial("all");
    setMaxPriceFcfa(MAX_CATALOG_PRICE_FCFA);
    setSortBy("newest");
  };

  const quickCategories = [
    { id: "all", label: locale === "fr" ? "Tout voir" : "All" },
    { id: "classique", label: locale === "fr" ? "Classiques" : "Classics" },
    { id: "oversize", label: "Oversize" },
    { id: "polo", label: "Polos" },
    { id: "capsule", label: "Capsule" },
  ];

  return (
    <div className="mx-auto max-w-7xl px-3 py-6 sm:px-6 sm:py-10">
      {/* Header */}
      <div className="flex items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-zinc-950 sm:text-4xl">
            {t.catalog.title}
          </h1>
          <p className="mt-1 hidden text-sm text-zinc-500 sm:block">{t.catalog.subtitle}</p>
        </div>
        <span className="text-xs font-bold text-zinc-500">
          {filteredProducts.length} {locale === "fr" ? "pièces" : "items"}
        </span>
      </div>

      {/* Mobile-first Quick Category Strip */}
      <div className="no-scrollbar mt-5 flex gap-2 overflow-x-auto pb-1">
        {quickCategories.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setCategory(c.id)}
            className={`shrink-0 rounded-full px-4.5 py-2 text-xs font-semibold transition ${
              category === c.id
                ? "bg-copper-600 text-white shadow-[0_8px_18px_-8px_rgba(181,98,53,0.7)]"
                : "bg-white text-zinc-700 ring-1 ring-copper-500/15 hover:bg-[#FFF9F5] hover:text-copper-700"
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {/* Mobile Action Bar: Search + Filter Drawer Trigger */}
      <div className="mt-3 flex items-center gap-2 lg:hidden">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-zinc-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.catalog.searchPlaceholder}
            className="input-field py-2 pl-9 text-xs"
          />
        </div>
        <button
          type="button"
          onClick={() => setMobileFiltersOpen(true)}
          className="inline-flex h-[42px] shrink-0 items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-3.5 text-xs font-bold text-zinc-950"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          <span>{locale === "fr" ? "Filtres" : "Filters"}</span>
          {activeFiltersCount > 0 && (
            <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-copper-600 px-1 text-[10px] text-white">
              {activeFiltersCount}
            </span>
          )}
        </button>
      </div>

      {/* Desktop Full Filter Bar */}
      <div className="mt-5 hidden rounded-3xl border border-copper-500/10 bg-white/95 p-4 shadow-[0_14px_34px_-16px_rgba(45,25,15,0.12)] backdrop-blur-md lg:block">
        <div className="grid gap-2.5 lg:grid-cols-6">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.catalog.searchPlaceholder}
              className="input-field min-h-0 h-10 pl-9 text-xs"
            />
          </div>

          <select
            value={size}
            onChange={(e) => setSize(e.target.value)}
            aria-label="Taille"
            className="input-field min-h-0 h-10 text-xs"
          >
            <option value="all">{t.catalog.allSizes}</option>
            {sizes.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            value={material}
            onChange={(e) => setMaterial(e.target.value)}
            aria-label="Matière"
            className="input-field min-h-0 h-10 text-xs"
          >
            <option value="all">{t.catalog.allMaterials}</option>
            {allMaterials.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as "newest" | "price_asc" | "price_desc")}
            aria-label="Tri"
            className="input-field min-h-0 h-10 text-xs"
          >
            <option value="newest">{t.catalog.sortNewest}</option>
            <option value="price_asc">{t.catalog.sortPriceAsc}</option>
            <option value="price_desc">{t.catalog.sortPriceDesc}</option>
          </select>

          <div className="flex h-10 items-center justify-between gap-2.5 rounded-xl border border-copper-500/20 bg-[#FFF9F5] px-3">
            <span className="shrink-0 text-xs font-semibold tabular-nums text-zinc-800">
              Max {formatFcfaExact(maxPriceFcfa)}
            </span>
            <input
              type="range"
              min={5000}
              max={MAX_CATALOG_PRICE_FCFA}
              step={2500}
              value={maxPriceFcfa}
              onChange={(e) => setMaxPriceFcfa(Number(e.target.value))}
              className="h-1.5 w-full max-w-[78px] cursor-pointer accent-copper-600"
            />
          </div>
        </div>

        <div className="mt-3.5 flex items-center justify-between gap-3 border-t border-copper-500/10 pt-3.5">
          <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => setColorId("all")}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-[11px] font-semibold transition ${
                colorId === "all"
                  ? "bg-copper-600 text-white shadow-sm"
                  : "bg-[#FFF9F5] text-zinc-700 ring-1 ring-copper-500/15 hover:text-copper-700"
              }`}
            >
              {locale === "fr" ? "Toutes couleurs" : "All colors"}
            </button>
            {colors.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setColorId(c.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-medium transition ${
                  colorId === c.id
                    ? "border-copper-600 bg-copper-600 text-white shadow-sm"
                    : "border-copper-500/15 bg-[#FFF9F5] text-zinc-700 hover:border-copper-500/40"
                }`}
              >
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full border border-black/15"
                  style={{ backgroundColor: c.hexCode }}
                />
                <span>{locale === "fr" ? c.commercialName : c.commercialNameEn}</span>
              </button>
            ))}
          </div>

          {activeFiltersCount > 0 && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-xs font-bold text-copper-600 hover:underline"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {t.catalog.resetFilters}
            </button>
          )}
        </div>
      </div>

      {/* Mobile Bottom-Sheet Filter Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 flex items-end bg-zinc-950/50 backdrop-blur-xs lg:hidden">
          <div className="max-h-[85vh] w-full overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
              <h2 className="font-display text-base font-bold uppercase text-zinc-950">
                {locale === "fr" ? "Filtres & Tri" : "Filters & Sort"}
              </h2>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="rounded-full bg-zinc-100 p-1.5"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <label className="text-xs font-bold uppercase text-zinc-600">
                  {locale === "fr" ? "Trier par" : "Sort by"}
                </label>
                <select
                  value={sortBy}
                  onChange={(e) =>
                    setSortBy(e.target.value as "newest" | "price_asc" | "price_desc")
                  }
                  className="input-field mt-1.5"
                >
                  <option value="newest">{t.catalog.sortNewest}</option>
                  <option value="price_asc">{t.catalog.sortPriceAsc}</option>
                  <option value="price_desc">{t.catalog.sortPriceDesc}</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold uppercase text-zinc-600">
                  {locale === "fr" ? "Taille" : "Size"}
                </label>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setSize("all")}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                      size === "all" ? "bg-zinc-950 text-white" : "bg-zinc-100 text-zinc-700"
                    }`}
                  >
                    Toutes
                  </button>
                  {sizes.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSize(s)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                        size === s ? "bg-zinc-950 text-white" : "bg-zinc-100 text-zinc-700"
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-bold uppercase text-zinc-600">
                  {locale === "fr" ? "Couleur" : "Color"}
                </label>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setColorId("all")}
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                      colorId === "all"
                        ? "bg-copper-600 text-white"
                        : "bg-[#FFF9F5] text-zinc-700 ring-1 ring-copper-500/15"
                    }`}
                  >
                    Toutes
                  </button>
                  {colors.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setColorId(c.id)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold ${
                        colorId === c.id
                          ? "border-copper-600 bg-copper-600 text-white"
                          : "border-copper-500/15 bg-[#FFF9F5] text-zinc-700"
                      }`}
                    >
                      <span
                        className="h-3 w-3 rounded-full border border-black/15"
                        style={{ backgroundColor: c.hexCode }}
                      />
                      {c.commercialName}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-zinc-700">
                  {locale === "fr" ? "Prix maximum :" : "Max price:"} {formatFcfaExact(maxPriceFcfa)}
                </label>
                <input
                  type="range"
                  min={5000}
                  max={MAX_CATALOG_PRICE_FCFA}
                  step={2500}
                  value={maxPriceFcfa}
                  onChange={(e) => setMaxPriceFcfa(Number(e.target.value))}
                  className="mt-2 w-full accent-copper-600"
                />
              </div>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  resetFilters();
                  setMobileFiltersOpen(false);
                }}
                className="btn-secondary text-xs"
              >
                {t.catalog.resetFilters}
              </button>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="btn-primary text-xs"
              >
                Voir ({filteredProducts.length})
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Crisp 2-column Mobile Grid -> 3-column Desktop Grid */}
      {loadingCatalog ? (
        <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="aspect-[4/5] animate-pulse rounded-3xl bg-[#F6E9E0]" />
          ))}
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="card-surface mt-8 p-10 text-center">
          <p className="text-sm font-bold text-zinc-950">{t.catalog.noResults}</p>
          <button type="button" onClick={resetFilters} className="btn-primary mt-4 text-xs">
            {t.catalog.resetFilters}
          </button>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-x-3 gap-y-6 sm:gap-6 lg:grid-cols-3">
          {filteredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function CatalogPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl px-4 py-12 text-sm">Chargement...</div>}>
      <CatalogContent />
    </Suspense>
  );
}
