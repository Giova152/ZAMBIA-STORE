"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Heart, Star } from "lucide-react";
import { Product } from "@/types/store";
import { useStore } from "@/context/StoreContext";
import { formatPrice } from "@/lib/format";
import { getProductMedia } from "@/lib/product-images";
import { useCurrentYear } from "@/lib/year";

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { locale, variants, colors, favorites, toggleFavorite } = useStore();
  const year = useCurrentYear();
  const productVariants = useMemo(
    () => variants.filter((v) => v.productId === product.id),
    [variants, product.id]
  );

  const availableColors = useMemo(() => {
    const ids = new Set(productVariants.map((v) => v.colorId));
    return colors.filter((c) => ids.has(c.id));
  }, [productVariants, colors]);

  const [selectedColorId, setSelectedColorId] = useState<string>("");

  const activeColor =
    availableColors.find((c) => c.id === selectedColorId) || availableColors[0];
  const media = getProductMedia(product, selectedColorId || undefined);

  const minPrice = useMemo(() => {
    if (productVariants.length === 0) return product.basePriceCents;
    return Math.min(...productVariants.map((v) => v.priceCents));
  }, [productVariants, product.basePriceCents]);

  const totalStock = useMemo(
    () => productVariants.reduce((sum, v) => sum + v.stock, 0),
    [productVariants]
  );

  const isFav = favorites.includes(product.id);
  const title = locale === "fr" ? product.title : product.titleEn;

  return (
    <article className="group flex flex-col rounded-3xl border border-white bg-white p-3 shadow-[0_14px_34px_-16px_rgba(45,25,15,0.12)] ring-1 ring-copper-500/10 transition duration-300 hover:-translate-y-1">
      {/* Studio Image Container with Warm Editorial Depth */}
      <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-[#FDF3EC]">
        <Link href={`/produit/${product.slug}`} className="block h-full w-full">
          <img
            src={media.front}
            alt={title}
            width={320}
            height={400}
            className="h-full w-full object-cover object-center transition duration-500 group-hover:scale-105"
          />
        </Link>

        {/* Top Left Badges */}
        <div className="pointer-events-none absolute left-3 top-3 flex flex-col items-start gap-1.5">
          {product.isNew && (
            <span className="rounded-full bg-copper-600 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white shadow-sm">
              {locale === "fr"
                ? `Édition ${year}`
                : locale === "es"
                  ? `Edición ${year}`
                  : locale === "pt"
                    ? `Edição ${year}`
                    : `${year} Edition`}
            </span>
          )}
          <span className="rounded-full bg-white/95 px-2.5 py-0.5 text-[10px] font-bold text-zinc-900 shadow-xs">
            {product.grammageGsm} g/m²
          </span>
        </div>

        {/* Favorite Button */}
        <button
          type="button"
          onClick={() => toggleFavorite(product.id)}
          aria-label={isFav ? "Retirer des favoris" : "Ajouter aux favoris"}
          className={`absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full backdrop-blur-sm transition ${
            isFav
              ? "bg-copper-600 text-white"
              : "bg-white/90 text-zinc-900 hover:bg-zinc-950 hover:text-white"
          }`}
        >
          <Heart className={`h-4 w-4 ${isFav ? "fill-current" : ""}`} />
        </button>

        {/* Quick Configure Hover Pill */}
        <Link
          href={`/produit/${product.slug}`}
          className="absolute bottom-3 left-3 right-3 translate-y-2 rounded-full bg-copper-600/95 py-2.5 text-center text-xs font-semibold text-white opacity-0 shadow-md backdrop-blur-sm transition duration-300 group-hover:translate-y-0 group-hover:opacity-100"
        >
          {totalStock > 0
            ? locale === "fr"
              ? "Personnaliser & Choisir taille"
              : "Customize & Select Size"
            : locale === "fr"
            ? "Voir le produit"
            : "View product"}
        </Link>
      </div>

      {/* Info Below Image (Clean Editorial Card) */}
      <div className="mt-3 flex flex-1 flex-col px-1 pb-1">
        <div className="flex items-center justify-between gap-2 text-[11px] text-zinc-500">
          <span className="font-semibold uppercase tracking-wider">{product.category}</span>
          <span className="inline-flex items-center gap-0.5 font-semibold text-zinc-800">
            <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
            4.9
          </span>
        </div>

        <Link href={`/produit/${product.slug}`} className="mt-1">
          <h3 className="font-display text-sm font-bold text-zinc-950 transition group-hover:text-copper-600 sm:text-base">
            {title}
          </h3>
        </Link>

        <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
          <span className="text-sm font-extrabold text-zinc-950">
            {formatPrice(minPrice, locale)}
          </span>
          <span
            className={`whitespace-nowrap text-[11px] font-semibold ${
              totalStock > 0 ? "text-emeraldBrand-700" : "text-red-600"
            }`}
          >
            {totalStock > 0
              ? locale === "fr"
                ? "● En stock"
                : locale === "es"
                ? "● En stock"
                : locale === "pt"
                ? "● Em stock"
                : "● In stock"
              : locale === "fr"
              ? "● Rupture de stock"
              : locale === "es"
              ? "● Agotado"
              : locale === "pt"
              ? "● Esgotado"
              : "● Sold out"}
          </span>
        </div>

        {/* Swatches */}
        <div className="mt-2.5 flex items-center gap-1.5">
          {availableColors.slice(0, 5).map((col) => (
            <button
              key={col.id}
              type="button"
              onClick={() => setSelectedColorId(col.id)}
              title={locale === "fr" ? col.commercialName : col.commercialNameEn}
              aria-label={col.commercialName}
              className={`h-4 w-4 rounded-full border transition ${
                activeColor?.id === col.id
                  ? "scale-110 ring-2 ring-copper-600 ring-offset-1"
                  : "border-black/20 hover:scale-110"
              }`}
              style={{ backgroundColor: col.hexCode }}
            />
          ))}
        </div>
      </div>
    </article>
  );
}
