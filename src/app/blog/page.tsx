"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { formatDate } from "@/lib/format";

export default function BlogPage() {
  const { locale, posts } = useStore();
  const [selectedCat, setSelectedCat] = useState<string>("all");

  const filtered = useMemo(() => {
    if (selectedCat === "all") return posts;
    return posts.filter((p) => p.category === selectedCat);
  }, [posts, selectedCat]);

  const categories = [
    { id: "all", fr: "Tous", en: "All" },
    { id: "classique", fr: "Tee-shirts classiques", en: "Classic Tees" },
    { id: "oversize", fr: "Oversize", en: "Oversize" },
    { id: "entretien", fr: "Entretien", en: "Care" },
    { id: "atelier", fr: "Atelier", en: "Atelier" },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="border-b border-sand-200 pb-6">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-copper-600">
          <BookOpen className="h-3.5 w-3.5" />
          Journal ZAMBIA STORE
        </span>
        <h1 className="mt-1 font-display text-3xl font-bold text-obsidian-900 sm:text-4xl">
          {locale === "fr" ? "Guides textile, coupes & coulisses" : "Textile Guides, Fits & Atelier"}
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-obsidian-700/75">
          {locale === "fr"
            ? "Tout savoir sur les tee-shirts classiques, les coupes oversize lourdes, le grammage et l'entretien."
            : "Everything about classic tees, heavyweight oversize silhouettes, fabric gsm, and garment care."}
        </p>
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        {categories.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setSelectedCat(c.id)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              selectedCat === c.id
                ? "bg-obsidian-900 text-white"
                : "bg-white border border-sand-300 text-obsidian-800 hover:border-obsidian-900"
            }`}
          >
            {locale === "fr" ? c.fr : c.en}
          </button>
        ))}
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        {filtered.map((post) => {
          const content = locale === "fr" ? post.fr : post.en;
          const coverMap: Record<string, string> = {
            classique: "/images/tee-lusaka-black.jpg",
            oversize: "/images/tee-kafue-emerald.jpg",
            entretien: "/images/tee-copper-classic.jpg",
            atelier: "/images/polo-atelier-navy.jpg",
          };
          const coverSrc = post.coverImage || coverMap[post.category] || "/images/hero-zambia.jpg";
          return (
            <article key={post.id} className="card-surface flex flex-col p-6">
              <div className="relative mb-5 aspect-[16/10] overflow-hidden rounded-xl bg-[#F4F4F5] ring-1 ring-black/5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={coverSrc}
                  alt={content.title}
                  className="h-full w-full object-cover object-center transition duration-500 hover:scale-105"
                />
              </div>
              <div className="flex items-center justify-between text-xs">
                <span
                  className="rounded-full px-2.5 py-0.5 font-semibold uppercase text-white"
                  style={{ backgroundColor: post.coverAccent }}
                >
                  {post.category}
                </span>
                <span className="text-obsidian-700/60">
                  {formatDate(post.createdAt, locale)} • {post.readingTimeMin} min
                </span>
              </div>
              <h2 className="mt-3 font-display text-xl font-bold text-obsidian-900">
                <Link href={`/blog/${post.slug}`} className="hover:text-copper-600">
                  {content.title}
                </Link>
              </h2>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-obsidian-700/80">
                {content.excerpt}
              </p>
              <Link
                href={`/blog/${post.slug}`}
                className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-copper-600 hover:text-copper-700"
              >
                {locale === "fr" ? "Lire l'article" : "Read article"}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </article>
          );
        })}
      </div>
    </div>
  );
}
