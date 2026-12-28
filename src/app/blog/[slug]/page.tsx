"use client";

import React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { formatDate } from "@/lib/format";

export default function BlogArticlePage() {
  const params = useParams();
  const slug = String(params?.slug || "");
  const { locale, posts } = useStore();

  const post = posts.find((p) => p.slug === slug);

  if (!post) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold text-obsidian-900">
          {locale === "fr" ? "Article introuvable" : "Article not found"}
        </h1>
        <Link href="/blog" className="btn-primary mt-5">
          {locale === "fr" ? "Retour au journal" : "Back to journal"}
        </Link>
      </div>
    );
  }

  const content = locale === "fr" ? post.fr : post.en;
  const coverMap: Record<string, string> = {
    classique: "/images/tee-lusaka-black.jpg",
    oversize: "/images/tee-kafue-emerald.jpg",
    entretien: "/images/tee-copper-classic.jpg",
    atelier: "/images/polo-atelier-navy.jpg",
  };
  const coverSrc = post.coverImage || coverMap[post.category] || "/images/hero-zambia.jpg";

  return (
    <article className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <Link
        href="/blog"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-obsidian-700 hover:text-copper-600"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        {locale === "fr" ? "Retour au journal" : "Back to journal"}
      </Link>

      <div className="mt-6 flex items-center gap-3 text-xs">
        <span
          className="rounded-full px-3 py-1 font-semibold uppercase text-white"
          style={{ backgroundColor: post.coverAccent }}
        >
          {post.category}
        </span>
        <span className="text-obsidian-700/70">
          {formatDate(post.createdAt, locale)} • {post.readingTimeMin} min
        </span>
      </div>

      <h1 className="mt-4 font-display text-3xl font-bold leading-tight text-obsidian-900 sm:text-4xl">
        {content.title}
      </h1>
      <p className="mt-3 text-base font-medium text-obsidian-700/85">{content.excerpt}</p>

      <div className="mt-6 aspect-[16/9] overflow-hidden rounded-2xl bg-[#F4F4F5] ring-1 ring-black/5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={coverSrc}
          alt={content.title}
          className="h-full w-full object-cover object-center"
        />
      </div>

      <div className="card-surface mt-8 space-y-5 p-6 text-sm leading-relaxed text-obsidian-800 sm:p-8">
        {content.content.map((para, idx) => (
          <p key={idx}>{para}</p>
        ))}
      </div>

      <div className="mt-8 flex items-center justify-between rounded-2xl bg-obsidian-900 p-6 text-white">
        <div>
          <p className="font-display text-lg font-bold">
            {locale === "fr" ? "Envie d'essayer cette coupe ?" : "Ready to try this fit?"}
          </p>
          <p className="text-xs text-sand-200/80">
            {locale === "fr"
              ? "Configurez votre taille, grammage et couleur validée dans le catalogue."
              : "Configure your size, gsm weight, and validated color in the catalog."}
          </p>
        </div>
        <Link href="/catalogue" className="btn-secondary shrink-0 text-xs">
          {locale === "fr" ? "Voir le catalogue" : "Browse catalog"}
        </Link>
      </div>
    </article>
  );
}
