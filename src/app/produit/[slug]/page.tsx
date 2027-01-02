"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Box,
  Check,
  ChevronDown,
  Film,
  Heart,
  Minus,
  Plus,
  RotateCcw,
  Ruler,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
  X,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { getDict } from "@/lib/i18n";
import { formatPrice, getStyleLabel } from "@/lib/format";
import { getProductMedia } from "@/lib/product-images";
import { GarmentSize, GarmentStyle } from "@/types/store";
import { VideoDemoPreview } from "@/components/VideoDemoModal";
import { ProductReviewsSection } from "@/components/ProductReviewsSection";
import { WhatsAppIcon } from "@/components/SocialIcons";

const Garment3DViewer = dynamic(
  () => import("@/components/Garment3DViewer").then((m) => m.Garment3DViewer),
  {
    ssr: false,
    loading: () => (
      <div className="flex aspect-square items-center justify-center rounded-2xl bg-zinc-100 text-xs text-zinc-600">
        Chargement du moteur WebGL 3D...
      </div>
    ),
  }
);

const ALL_SIZES: GarmentSize[] = ["XS", "S", "M", "L", "XL", "XXL", "XXXL", "4XL"];

export default function ProductDetailPage() {
  const params = useParams();
  const slug = String(params?.slug || "");
  const {
    locale,
    settings,
    products,
    variants,
    colors,
    loadingCatalog,
    addToCart,
    favorites,
    toggleFavorite,
  } = useStore();
  const t = getDict(locale);

  const product = useMemo(() => products.find((p) => p.slug === slug), [products, slug]);
  const productVariants = useMemo(
    () => (product ? variants.filter((v) => v.productId === product.id) : []),
    [variants, product]
  );

  const availableColors = useMemo(() => {
    const ids = new Set(productVariants.map((v) => v.colorId));
    return colors.filter((c) => ids.has(c.id));
  }, [productVariants, colors]);

  const [selectedStyle, setSelectedStyle] = useState<GarmentStyle>("col_rond");
  const [selectedMaterial, setSelectedMaterial] = useState<string>("");
  const [selectedColorId, setSelectedColorId] = useState<string>("");
  const [selectedSize, setSelectedSize] = useState<GarmentSize>("M");
  const [quantity, setQuantity] = useState<number>(1);

  // Vestiaire-style flocage customization
  const [flocageEnabled, setFlocageEnabled] = useState(false);
  const [flocageName, setFlocageName] = useState("");
  const [flocageNumber, setFlocageNumber] = useState("");
  const [badgeEnabled, setBadgeEnabled] = useState(false);

  const [activeSlide, setActiveSlide] = useState<"front" | "back" | "3d" | "video">("front");
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [sharedCopied, setSharedCopied] = useState(false);
  const [reviewSummary, setReviewSummary] = useState<{ average: number; count: number }>({
    average: 0,
    count: 0,
  });
  const [addedFeedback, setAddedFeedback] = useState(false);

  useEffect(() => {
    if (!product) return;
    setSelectedStyle(product.stylesAvailable[0] || "col_rond");
    setSelectedMaterial(product.materialsAvailable[0] || "Coton bio peigné");
    if (availableColors[0]) {
      setSelectedColorId(availableColors[0].id);
    }
  }, [product, availableColors]);

  const activeVariant = useMemo(() => {
    return productVariants.find(
      (v) =>
        v.style === selectedStyle &&
        v.material === selectedMaterial &&
        v.colorId === selectedColorId &&
        v.size === selectedSize
    );
  }, [productVariants, selectedStyle, selectedMaterial, selectedColorId, selectedSize]);

  const activeColor = useMemo(
    () => availableColors.find((c) => c.id === selectedColorId) || availableColors[0],
    [availableColors, selectedColorId]
  );

  const customString = useMemo(() => {
    const parts: string[] = [];
    if (flocageEnabled) {
      const name = flocageName.trim().toUpperCase();
      const num = flocageNumber.trim();
      if (name || num) {
        parts.push([name, num ? `#${num}` : ""].filter(Boolean).join(" "));
      }
    }
    if (badgeEnabled) {
      parts.push("Écusson");
    }
    return parts.join(" + ").slice(0, 18);
  }, [flocageEnabled, flocageName, flocageNumber, badgeEnabled]);

  const flocageFeeCents =
    flocageEnabled && (flocageName.trim() || flocageNumber.trim())
      ? settings.flocageFeeCents
      : 0;
  const badgeFeeCents = badgeEnabled ? settings.badgeFeeCents : 0;
  const unitPriceCents =
    (activeVariant?.priceCents ?? product?.basePriceCents ?? 0) +
    flocageFeeCents +
    badgeFeeCents;
  const lineTotalCents = unitPriceCents * quantity;
  const maxStock = activeVariant?.stock ?? 0;

  useEffect(() => {
    if (maxStock > 0 && quantity > maxStock) {
      setQuantity(maxStock);
    }
  }, [maxStock, quantity]);

  if (loadingCatalog) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="aspect-square animate-pulse rounded-2xl bg-zinc-100 lg:col-span-6" />
          <div className="h-96 animate-pulse rounded-2xl bg-zinc-100 lg:col-span-6" />
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold text-zinc-950">
          {locale === "fr" ? "Produit introuvable" : "Product not found"}
        </h1>
        <Link href="/catalogue" className="btn-primary mt-6">
          {t.product.backToCatalog}
        </Link>
      </div>
    );
  }

  const media = getProductMedia(product, selectedColorId || undefined);
  const isFav = favorites.includes(product.id);
  const title = locale === "fr" ? product.title : product.titleEn;
  const subtitle = locale === "fr" ? product.subtitle : product.subtitleEn;
  const description = locale === "fr" ? product.description : product.descriptionEn;
  const care = locale === "fr" ? product.careInstructions : product.careInstructionsEn;

  const isSizeAvailable = (s: GarmentSize) => {
    const match = productVariants.find(
      (v) =>
        v.style === selectedStyle &&
        v.material === selectedMaterial &&
        v.colorId === selectedColorId &&
        v.size === s
    );
    return {
      exists: Boolean(match),
      inStock: Boolean(match && match.stock > 0 && match.status === "active"),
      stock: match?.stock ?? 0,
    };
  };

  const handleAddToCart = () => {
    if (!activeVariant || activeVariant.stock <= 0 || !activeColor) return;
    addToCart(
      {
        productId: product.id,
        productSlug: product.slug,
        productTitle: product.title,
        variantId: activeVariant.id,
        sku: activeVariant.sku,
        size: activeVariant.size,
        colorId: activeColor.id,
        colorName: activeColor.commercialName,
        colorHex: activeColor.hexCode,
        material: activeVariant.material,
        style: activeVariant.style,
        quantity,
        unitPriceCents,
        customPrintText: customString || undefined,
        designMotif: product.designMotif,
      },
      true
    );
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 1800);
  };

  return (
    <div className="pb-24 lg:pb-12">
      {/* Breadcrumb bar */}
      <div className="border-b border-zinc-200 bg-zinc-50">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-2.5 text-xs sm:px-6">
          <Link
            href="/catalogue"
            className="inline-flex items-center gap-1.5 font-semibold text-zinc-600 hover:text-zinc-950"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {locale === "fr" ? "Retour au vestiaire" : "Back to shop"}
          </Link>
          <span className="font-semibold uppercase tracking-wider text-zinc-500">
            {product.category} • {product.grammageGsm} g/m²
          </span>
        </div>
      </div>

      <div className="mx-auto max-w-7xl sm:px-6 lg:pt-8">
        <div className="grid gap-6 lg:grid-cols-12 lg:gap-12">
          {/* LEFT: Edge-to-edge Full-Bleed Mobile Gallery + Sticky Desktop */}
          <div className="lg:col-span-6">
            <div className="lg:sticky lg:top-24">
              <div className="relative overflow-hidden bg-[#F4F4F5] sm:rounded-2xl">
                {activeSlide === "front" && (
                  <div className="relative aspect-square">
                    <img
                      src={media.front}
                      alt={`${title} — Face`}
                      className="h-full w-full object-cover"
                    />
                    {badgeEnabled && (
                      <div className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-emeraldBrand-700 font-display text-xs font-extrabold text-white shadow-lg">
                        Z
                      </div>
                    )}
                  </div>
                )}

                {activeSlide === "back" && (
                  <div className="relative aspect-square">
                    <img
                      src={media.back}
                      alt={`${title} — Dos`}
                      className="h-full w-full object-cover"
                    />
                    {/* Live Flocage Overlay on Back View */}
                    {flocageEnabled && (flocageName.trim() || flocageNumber.trim()) && (
                      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center pb-14">
                        {flocageName.trim() && (
                          <span className="font-display text-xl font-extrabold uppercase tracking-[0.22em] text-zinc-900 drop-shadow-xs sm:text-2xl">
                            {flocageName.trim().toUpperCase()}
                          </span>
                        )}
                        {flocageNumber.trim() && (
                          <span className="font-display text-6xl font-black leading-none tracking-tight text-zinc-900 drop-shadow-xs sm:text-7xl">
                            {flocageNumber.trim()}
                          </span>
                        )}
                      </div>
                    )}
                    <span className="absolute bottom-3 left-3 rounded-lg bg-zinc-950/80 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
                      {locale === "fr" ? "Vue Dos • Aperçu Flocage" : "Back View • Print Preview"}
                    </span>
                  </div>
                )}

                {activeSlide === "3d" && (
                  <Garment3DViewer
                    colorHex={activeColor?.hexCode || "#18181B"}
                    style={selectedStyle}
                    grammageGsm={product.grammageGsm}
                    locale={locale}
                  />
                )}

                {activeSlide === "video" && (
                  <VideoDemoPreview
                    frontImageUrl={media.front}
                    backImageUrl={media.back}
                    productTitle={title}
                    colorName={
                      activeColor
                        ? locale === "fr"
                          ? activeColor.commercialName
                          : activeColor.commercialNameEn
                        : ""
                    }
                    grammageGsm={product.grammageGsm}
                    customText={customString}
                    locale={locale}
                  />
                )}

                {/* Top badges */}
                <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap gap-1.5">
                  <span className="rounded-md bg-zinc-950 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
                    {locale === "fr" ? "Édition Atelier" : "Atelier Edition"}
                  </span>
                  <span className="rounded-md bg-white/95 px-2.5 py-1 text-[10px] font-bold text-zinc-900 shadow-xs">
                    {product.grammageGsm} g/m²
                  </span>
                </div>

                {/* Favorite Button */}
                <button
                  type="button"
                  onClick={() => toggleFavorite(product.id)}
                  aria-label="Favori"
                  className={`absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full shadow-sm transition ${
                    isFav
                      ? "bg-copper-600 text-white"
                      : "bg-white/95 text-zinc-900 hover:bg-zinc-950 hover:text-white"
                  }`}
                >
                  <Heart className={`h-4 w-4 ${isFav ? "fill-current" : ""}`} />
                </button>
              </div>

              {/* Thumbnail Strip (Face / Dos / 3D / Vidéo) */}
              <div className="mt-2.5 grid grid-cols-4 gap-2 px-3 sm:mt-3 sm:gap-2.5 sm:px-0">
                <button
                  type="button"
                  onClick={() => setActiveSlide("front")}
                  className={`relative aspect-square overflow-hidden rounded-xl border-2 bg-[#F4F4F5] transition ${
                    activeSlide === "front" ? "border-zinc-950" : "border-transparent opacity-70 hover:opacity-100"
                  }`}
                >
                  <img src={media.front} alt="Vue face" className="h-full w-full object-cover" />
                  <span className="absolute bottom-1 left-1 rounded bg-black/70 px-1.5 py-0.5 text-[9px] font-bold uppercase text-white">
                    Face
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveSlide("back")}
                  className={`relative aspect-square overflow-hidden rounded-xl border-2 bg-[#F4F4F5] transition ${
                    activeSlide === "back" ? "border-zinc-950" : "border-transparent opacity-70 hover:opacity-100"
                  }`}
                >
                  <img src={media.back} alt="Vue dos" className="h-full w-full object-cover" />
                  <span className="absolute bottom-1 left-1 rounded bg-black/70 px-1.5 py-0.5 text-[9px] font-bold uppercase text-white">
                    Dos
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveSlide("3d")}
                  className={`flex aspect-square flex-col items-center justify-center gap-1 rounded-xl border-2 bg-zinc-100 text-zinc-900 transition ${
                    activeSlide === "3d" ? "border-zinc-950 bg-zinc-950 text-white" : "border-transparent hover:bg-zinc-200"
                  }`}
                >
                  <Box className="h-5 w-5" />
                  <span className="text-[10px] font-bold uppercase">3D WebGL</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveSlide("video")}
                  className={`flex aspect-square flex-col items-center justify-center gap-1 rounded-xl border-2 bg-zinc-100 text-zinc-900 transition ${
                    activeSlide === "video" ? "border-zinc-950 bg-zinc-950 text-white" : "border-transparent hover:bg-zinc-200"
                  }`}
                >
                  <Film className="h-5 w-5" />
                  <span className="text-[10px] font-bold uppercase">Vidéo</span>
                </button>
              </div>
            </div>
          </div>

          {/* RIGHT: Step-by-step Vestiaire Configurator */}
          <div className="px-4 sm:px-0 lg:col-span-6">
            {/* Rating + Title + Price */}
            <a href="#avis" className="inline-flex items-center gap-2 text-xs hover:opacity-80">
              <div className="flex items-center gap-0.5 text-amber-400">
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star
                    key={n}
                    className={`h-3.5 w-3.5 ${
                      reviewSummary.count === 0 || n <= Math.round(reviewSummary.average)
                        ? "fill-current"
                        : "text-zinc-300"
                    }`}
                  />
                ))}
              </div>
              {reviewSummary.count > 0 ? (
                <>
                  <span className="font-bold text-zinc-900">
                    {reviewSummary.average.toFixed(1)}/5
                  </span>
                  <span className="text-zinc-500">
                    ({reviewSummary.count} {locale === "fr" ? "avis" : "reviews"})
                  </span>
                </>
              ) : (
                <span className="text-zinc-500">
                  {locale === "fr" ? "Laisser le premier avis" : "Be the first to review"}
                </span>
              )}
            </a>

            <h1 className="mt-2 font-display text-2xl font-bold uppercase tracking-tight text-zinc-950 sm:text-3xl">
              {title}
            </h1>
            <p className="mt-1 text-sm text-zinc-600">{subtitle}</p>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-y border-zinc-200 py-3.5">
              <div className="flex items-baseline gap-2.5">
                <span className="font-display text-3xl font-extrabold text-zinc-950">
                  {formatPrice(unitPriceCents, locale)}
                </span>
                {(flocageFeeCents > 0 || badgeFeeCents > 0) && (
                  <span className="rounded-md bg-copper-100 px-2 py-0.5 text-[11px] font-bold text-copper-700">
                    +{formatPrice(flocageFeeCents + badgeFeeCents, locale)} perso
                  </span>
                )}
              </div>

              <div className="text-xs font-bold">
                {!activeVariant ? (
                  <span className="text-red-600">● {t.product.unavailable}</span>
                ) : activeVariant.stock > 3 ? (
                  <span className="text-emeraldBrand-700">
                    ● {locale === "fr" ? "En stock — Expédié sous 48h" : "In stock — Ships in 48h"}
                  </span>
                ) : activeVariant.stock > 0 ? (
                  <span className="text-amber-600">
                    ● {locale === "fr" ? `Plus que ${activeVariant.stock} en stock !` : `Only ${activeVariant.stock} left!`}
                  </span>
                ) : (
                  <span className="text-red-600">● {t.product.outOfStock}</span>
                )}
              </div>
            </div>

            {/* ÉTAPE 1 : Version / Coupe & Matière */}
            <div className="mt-6">
              <p className="text-xs font-extrabold uppercase tracking-wider text-zinc-950">
                1. {locale === "fr" ? "Choisissez votre version & matière" : "Choose fit & fabric"}
              </p>
              <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                {product.stylesAvailable.map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setSelectedStyle(st)}
                    className={`rounded-xl border-2 p-3 text-left transition ${
                      selectedStyle === st
                        ? "border-zinc-950 bg-zinc-950 text-white"
                        : "border-zinc-200 bg-white text-zinc-900 hover:border-zinc-400"
                    }`}
                  >
                    <p className="text-xs font-extrabold uppercase">{getStyleLabel(st, locale)}</p>
                    <p
                      className={`mt-0.5 text-[11px] ${
                        selectedStyle === st ? "text-zinc-300" : "text-zinc-500"
                      }`}
                    >
                      {st === "oversize"
                        ? "Coupe ample • Boxy"
                        : st === "polo"
                        ? "Maille piquée • Col"
                        : "Coupe droite atelier"}
                    </p>
                  </button>
                ))}
              </div>

              <div className="mt-2.5 flex flex-wrap gap-2">
                {product.materialsAvailable.map((mat) => (
                  <button
                    key={mat}
                    type="button"
                    onClick={() => setSelectedMaterial(mat)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
                      selectedMaterial === mat
                        ? "border-copper-600 bg-copper-100 text-copper-700"
                        : "border-zinc-200 bg-zinc-50 text-zinc-700 hover:border-zinc-400"
                    }`}
                  >
                    {mat}
                  </button>
                ))}
              </div>
            </div>

            {/* ÉTAPE 2 : Coloris validé */}
            <div className="mt-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-extrabold uppercase tracking-wider text-zinc-950">
                  2. {t.product.color}
                </p>
                {activeColor && (
                  <span className="text-xs font-semibold text-zinc-600">
                    {locale === "fr" ? activeColor.commercialName : activeColor.commercialNameEn}{" "}
                    <span className="text-zinc-400">({activeColor.internalRef})</span>
                  </span>
                )}
              </div>
              <div className="no-scrollbar mt-2.5 flex gap-2 overflow-x-auto pb-1 sm:flex-wrap">
                {availableColors.map((col) => (
                  <button
                    key={col.id}
                    type="button"
                    onClick={() => {
                      setSelectedColorId(col.id);
                      setActiveSlide("front");
                    }}
                    className={`flex shrink-0 items-center gap-2 rounded-xl border-2 px-3 py-2 text-xs font-bold transition ${
                      selectedColorId === col.id
                        ? "border-zinc-950 bg-zinc-50 text-zinc-950"
                        : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400"
                    }`}
                  >
                    <span
                      className="h-4 w-4 rounded-full border border-black/15"
                      style={{ backgroundColor: col.hexCode }}
                    />
                    <span>{locale === "fr" ? col.commercialName : col.commercialNameEn}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* ÉTAPE 3 : Taille + Guide des tailles */}
            <div className="mt-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-extrabold uppercase tracking-wider text-zinc-950">
                  3. {t.product.size}
                </p>
                <button
                  type="button"
                  onClick={() => setSizeGuideOpen(true)}
                  className="inline-flex items-center gap-1 text-xs font-bold text-copper-600 hover:underline"
                >
                  <Ruler className="h-3.5 w-3.5" />
                  {locale === "fr" ? "Guide des tailles" : "Size Guide"}
                </button>
              </div>

              <div className="mt-2.5 grid grid-cols-4 gap-2 sm:grid-cols-8">
                {ALL_SIZES.map((s) => {
                  const status = isSizeAvailable(s);
                  const disabled = !status.exists || !status.inStock;
                  return (
                    <button
                      key={s}
                      type="button"
                      disabled={disabled}
                      onClick={() => setSelectedSize(s)}
                      className={`rounded-xl border-2 py-2.5 text-xs font-extrabold transition ${
                        selectedSize === s && !disabled
                          ? "border-zinc-950 bg-zinc-950 text-white"
                          : disabled
                          ? "cursor-not-allowed border-zinc-100 bg-zinc-50 text-zinc-300 line-through"
                          : "border-zinc-200 bg-white text-zinc-950 hover:border-zinc-950"
                      }`}
                    >
                      {s}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* ÉTAPE 4 : Flocage & Écusson (Style Vestiaire) */}
            <div className="mt-6 rounded-2xl border border-zinc-200 bg-zinc-50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-extrabold uppercase tracking-wider text-zinc-950">
                  4. {locale === "fr" ? "Flocage & Personnalisation" : "Custom Print & Patch"}
                </p>
                <span className="text-[11px] font-semibold text-zinc-500">
                  {locale === "fr" ? "Optionnel" : "Optional"}
                </span>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setFlocageEnabled(false)}
                  className={`rounded-xl border-2 py-2.5 text-xs font-bold transition ${
                    !flocageEnabled
                      ? "border-zinc-950 bg-white text-zinc-950 shadow-xs"
                      : "border-transparent bg-zinc-200/60 text-zinc-600"
                  }`}
                >
                  {locale === "fr" ? "Sans flocage (Inclus)" : "No print (Included)"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFlocageEnabled(true);
                    setActiveSlide("back");
                  }}
                  className={`rounded-xl border-2 py-2.5 text-xs font-bold transition ${
                    flocageEnabled
                      ? "border-copper-600 bg-white text-copper-700 shadow-xs"
                      : "border-transparent bg-zinc-200/60 text-zinc-600"
                  }`}
                >
                  {locale === "fr"
                    ? `Flocage Dos (+${formatPrice(500, locale)})`
                    : `Back Print (+${formatPrice(500, locale)})`}
                </button>
              </div>

              {flocageEnabled && (
                <div className="mt-3 grid grid-cols-3 gap-2.5">
                  <div className="col-span-2">
                    <label className="text-[11px] font-bold text-zinc-700">
                      {locale === "fr" ? "Nom / Texte dos" : "Back Name / Text"}
                    </label>
                    <input
                      type="text"
                      maxLength={12}
                      value={flocageName}
                      onChange={(e) => {
                        setFlocageName(e.target.value);
                        setActiveSlide("back");
                      }}
                      placeholder="Ex: LUSAKA"
                      className="input-field mt-1 py-2 text-xs uppercase"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-zinc-700">
                      {locale === "fr" ? "Numéro" : "Number"}
                    </label>
                    <input
                      type="text"
                      maxLength={2}
                      value={flocageNumber}
                      onChange={(e) => {
                        setFlocageNumber(e.target.value.replace(/[^0-9]/g, ""));
                        setActiveSlide("back");
                      }}
                      placeholder="26"
                      className="input-field mt-1 py-2 text-xs"
                    />
                  </div>
                </div>
              )}

              {/* Optional Chest Patch */}
              <label className="mt-3 flex cursor-pointer items-center justify-between rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-xs">
                <div className="flex min-w-0 items-center gap-2.5">
                  <input
                    type="checkbox"
                    checked={badgeEnabled}
                    onChange={(e) => {
                      setBadgeEnabled(e.target.checked);
                      if (e.target.checked) setActiveSlide("front");
                    }}
                    className="h-4 w-4 shrink-0 accent-copper-600"
                  />
                  <span className="font-bold leading-snug text-zinc-900">
                    {locale === "fr" ? "Ajouter l'écusson brodé ZAMBIA" : "Add embroidered ZAMBIA patch"}
                  </span>
                </div>
                <span className="shrink-0 pl-2 font-extrabold text-copper-700">
                  +{formatPrice(300, locale)}
                </span>
              </label>
            </div>

            {/* Quantity + Primary Add to Cart CTA */}
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="inline-flex h-12 shrink-0 items-center self-start rounded-xl border border-zinc-300 bg-white sm:self-auto">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={!activeVariant || activeVariant.stock <= 0 || quantity <= 1}
                  className="px-3 text-zinc-900 hover:text-copper-600 disabled:opacity-40"
                  aria-label="Diminuer"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <input
                  type="number"
                  min={1}
                  max={Math.max(1, maxStock)}
                  value={quantity}
                  disabled={!activeVariant || activeVariant.stock <= 0}
                  onChange={(e) => {
                    const parsed = parseInt(e.target.value, 10);
                    if (Number.isNaN(parsed)) return;
                    setQuantity(Math.min(Math.max(1, maxStock), Math.max(1, parsed)));
                  }}
                  aria-label={t.product.quantity}
                  className="w-12 border-x border-zinc-200 bg-transparent py-1 text-center text-sm font-extrabold text-zinc-950 outline-none disabled:opacity-50 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                />
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(Math.max(1, maxStock), q + 1))}
                  disabled={!activeVariant || activeVariant.stock <= 0 || quantity >= maxStock}
                  className="px-3 text-zinc-900 hover:text-copper-600 disabled:opacity-40"
                  aria-label="Augmenter"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={!activeVariant || activeVariant.stock <= 0}
                onClick={handleAddToCart}
                className="btn-primary h-12 w-full text-sm uppercase tracking-wider sm:w-auto sm:flex-1"
              >
                {addedFeedback ? (
                  <>
                    <Check className="h-4 w-4" />
                    {t.product.added}
                  </>
                ) : (
                  <>
                    <ShoppingBag className="h-4 w-4" />
                    {t.product.addToCart} — {formatPrice(lineTotalCents, locale)}
                  </>
                )}
              </button>
            </div>

            {/* Quick Share + WhatsApp Atelier Inquiry */}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  const shareUrl = typeof window !== "undefined" ? window.location.href : "";
                  try {
                    if (typeof navigator !== "undefined" && navigator.share) {
                      await navigator.share({
                        title: `${title} — ${settings.storeName}`,
                        text: subtitle,
                        url: shareUrl,
                      });
                      return;
                    }
                  } catch {
                    // Fallback clipboard
                  }
                  if (typeof navigator !== "undefined" && navigator.clipboard) {
                    await navigator.clipboard.writeText(shareUrl).catch(() => {});
                    setSharedCopied(true);
                    setTimeout(() => setSharedCopied(false), 2000);
                  }
                }}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-zinc-700 transition hover:border-zinc-400 hover:text-zinc-950"
              >
                {sharedCopied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    {locale === "fr" ? "Lien copié" : "Link copied"}
                  </>
                ) : (
                  <>
                    <Share2 className="h-3.5 w-3.5" />
                    {locale === "fr" ? "Partager" : "Share"}
                  </>
                )}
              </button>

              {settings.socialWhatsapp && settings.socialWhatsapp.trim().length > 0 && (
                <a
                  href={`${settings.socialWhatsapp.replace(/\?.*$/, "")}?text=${encodeURIComponent(
                    `${
                      locale === "fr" ? "Bonjour, je suis intéressé(e) par" : "Hello, I'm interested in"
                    } ${title} (${selectedSize}, ${activeColor?.commercialName || ""}) : ${
                      typeof window !== "undefined" ? window.location.href : ""
                    }`
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100"
                >
                  <WhatsAppIcon className="h-3.5 w-3.5" />
                  {locale === "fr" ? "Question WhatsApp" : "Ask on WhatsApp"}
                </a>
              )}
            </div>

            {/* Reassurance Block */}
            <div className="mt-5 grid grid-cols-1 gap-2.5 rounded-2xl border border-copper-500/15 bg-[#FFF9F5] p-4 text-xs sm:grid-cols-3">
              <div className="flex items-center gap-2">
                <Truck className="h-4 w-4 shrink-0 text-emeraldBrand-700" />
                <span className="font-semibold text-zinc-800">
                  {locale === "fr"
                    ? `Expédition 48h (Offerte ≥ ${formatPrice(settings.freeShippingThresholdCents, locale)})`
                    : `Ships in 48h (Free ≥ ${formatPrice(settings.freeShippingThresholdCents, locale)})`}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <RotateCcw className="h-4 w-4 shrink-0 text-emeraldBrand-700" />
                <span className="font-semibold text-zinc-800">
                  {locale === "fr" ? "Garanti 30 jours satisfait ou remboursé" : "30-day money-back guarantee"}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 shrink-0 text-emeraldBrand-700" />
                <span className="font-semibold text-zinc-800">
                  {locale === "fr" ? "Paiement sécurisé" : "Secure checkout"}
                </span>
              </div>
            </div>

            {/* Accordions */}
            <div className="mt-6 divide-y divide-zinc-200 border-t border-zinc-200">
              <details className="group py-4" open>
                <summary className="flex cursor-pointer list-none items-center justify-between text-xs font-extrabold uppercase tracking-wider text-zinc-950">
                  <span>{locale === "fr" ? "Description & Grammage vérifié" : "Description & Verified GSM"}</span>
                  <ChevronDown className="h-4 w-4 transition group-open:rotate-180" />
                </summary>
                <p className="mt-2.5 text-sm leading-relaxed text-zinc-600">{description}</p>
                <p className="mt-2 text-xs font-semibold text-zinc-900">
                  SKU actif : {activeVariant?.sku || "—"} • Grammage atelier : {product.grammageGsm} g/m²
                </p>
              </details>

              <details className="group py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between text-xs font-extrabold uppercase tracking-wider text-zinc-950">
                  <span>{t.product.care}</span>
                  <ChevronDown className="h-4 w-4 transition group-open:rotate-180" />
                </summary>
                <p className="mt-2.5 text-sm text-zinc-600">{care}</p>
              </details>

              <details className="group py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between text-xs font-extrabold uppercase tracking-wider text-zinc-950">
                  <span>{locale === "fr" ? "Livraison, Retours & Print-on-demand" : "Shipping, Returns & POD"}</span>
                  <ChevronDown className="h-4 w-4 transition group-open:rotate-180" />
                </summary>
                <p className="mt-2.5 text-sm leading-relaxed text-zinc-600">{t.product.podNotice}</p>
              </details>
            </div>
          </div>
        </div>

        {/* Section Avis Clients Vérifiés */}
        <ProductReviewsSection
          productId={product.id}
          onSummaryChange={setReviewSummary}
        />
      </div>

      {/* Sticky Mobile Add-to-Cart Bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-zinc-200 bg-white/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-2xl backdrop-blur-md lg:hidden">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-xs font-bold text-zinc-950">
              {selectedSize}
              {activeColor ? ` • ${activeColor.commercialName}` : ""}
            </p>
            <p className="font-display text-base font-extrabold text-zinc-950 sm:text-lg">
              {formatPrice(lineTotalCents, locale)}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <div className="inline-flex h-10 items-center rounded-lg border border-zinc-300 bg-white">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                disabled={!activeVariant || activeVariant.stock <= 0 || quantity <= 1}
                aria-label="Diminuer"
                className="px-1.5 text-zinc-900 disabled:opacity-40 sm:px-2"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="w-5 text-center text-xs font-extrabold">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(Math.max(1, maxStock), q + 1))}
                disabled={!activeVariant || activeVariant.stock <= 0 || quantity >= maxStock}
                aria-label="Augmenter"
                className="px-1.5 text-zinc-900 disabled:opacity-40 sm:px-2"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          <button
            type="button"
            disabled={!activeVariant || activeVariant.stock <= 0}
            onClick={handleAddToCart}
            className="btn-primary px-3 py-3 text-xs uppercase tracking-wider sm:px-5"
          >
            <ShoppingBag className="h-4 w-4" />
            {locale === "fr" ? "Ajouter" : "Add"}
          </button>
          </div>
        </div>
      </div>

      {/* Size Guide Modal */}
      {sizeGuideOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-3 backdrop-blur-xs sm:p-4"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSizeGuideOpen(false);
          }}
        >
          <div className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-4 shadow-2xl sm:p-6">
            <div className="flex items-start justify-between gap-3 border-b border-zinc-200 pb-3">
              <h2 className="font-display text-base font-bold uppercase text-zinc-950 sm:text-lg">
                {locale === "fr" ? "Guide des tailles (en cm)" : "Size Guide (cm)"}
              </h2>
              <button
                type="button"
                onClick={() => setSizeGuideOpen(false)}
                aria-label="Fermer"
                className="shrink-0 rounded-full bg-zinc-100 p-1.5 text-zinc-700 hover:bg-zinc-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[420px] text-left text-xs">
              <thead>
                <tr className="border-b border-zinc-200 text-zinc-500">
                  <th className="py-2">Taille</th>
                  <th className="py-2">Poitrine (cm)</th>
                  <th className="py-2">Longueur (cm)</th>
                  <th className="py-2">Coupe conseillée</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 font-medium text-zinc-800">
                {[
                  ["XS", "48", "66", "Ajustée"],
                  ["S", "51", "69", "Standard"],
                  ["M", "54", "72", "Standard / Boxy"],
                  ["L", "57", "74", "Confort"],
                  ["XL", "60", "76", "Ample"],
                  ["XXL", "63", "78", "Ample"],
                  ["XXXL", "66", "80", "Très ample"],
                ].map((row) => (
                  <tr key={row[0]}>
                    <td className="py-2 font-extrabold">{row[0]}</td>
                    <td className="py-2">{row[1]} cm</td>
                    <td className="py-2">{row[2]} cm</td>
                    <td className="py-2 text-zinc-500">{row[3]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
