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
      <div className="border-b border-copper-500/15 pb-6">
        <span className="inline-flex items-center gap-2 rounded-full bg-[#FDECE6] px-3.5 py-1.5 text-xs font-semibold text-copper-700">
          <BookOpen className="h-3.5 w-3.5" />
          Journal ZAMBIA STORE
        </span>
        <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-zinc-950 sm:text-4xl">
          {locale === "fr" ? "Guides textile, coupes & coulisses" : "Textile Guides, Fits & Atelier"}
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-zinc-600">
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
            className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
              selectedCat === c.id
                ? "bg-copper-600 text-white shadow-[0_8px_18px_-8px_rgba(181,98,53,0.7)]"
                : "bg-white text-zinc-700 ring-1 ring-copper-500/15 hover:bg-[#FFF9F5] hover:text-copper-700"
            }`}
          >
            {locale === "fr" ? c.fr : c.en}
          </button>
        ))}
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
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
            <article key={post.id} className="card-surface group flex flex-col p-5 transition duration-300 hover:-translate-y-1">
              <div className="relative mb-4 aspect-[16/10] overflow-hidden rounded-2xl bg-[#FDF3EC]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={coverSrc}
                  alt={content.title}
                  className="h-full w-full object-cover object-center transition duration-500 group-hover:scale-105"
                />
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FDF3EC] px-2.5 py-0.5 font-semibold capitalize text-copper-700">
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: post.coverAccent }}
                  />
                  {post.category}
                </span>
                <span className="text-zinc-500">
                  {formatDate(post.createdAt, locale)} · {post.readingTimeMin} min
                </span>
              </div>
              <h2 className="mt-3 font-display text-lg font-bold leading-snug text-zinc-950">
                <Link href={`/blog/${post.slug}`} className="transition hover:text-copper-600">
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
