import type { MetadataRoute } from "next";
import { readStoreAsync } from "@/lib/store-server";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://zambia-store.com";
  const store = await readStoreAsync();
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${siteUrl}/`, lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: `${siteUrl}/catalogue`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${siteUrl}/blog`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${siteUrl}/sav`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${siteUrl}/suivi`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${siteUrl}/legal`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
  ];

  const productRoutes: MetadataRoute.Sitemap = store.products
    .filter((p) => p.status === "published")
    .map((p) => ({
      url: `${siteUrl}/produit/${p.slug}`,
      lastModified: new Date(p.createdAt),
      changeFrequency: "weekly",
      priority: 0.85,
    }));

  const blogRoutes: MetadataRoute.Sitemap = store.posts
    .filter((p) => p.published)
    .map((p) => ({
      url: `${siteUrl}/blog/${p.slug}`,
      lastModified: new Date(p.createdAt),
      changeFrequency: "monthly",
      priority: 0.7,
    }));

  return [...staticRoutes, ...productRoutes, ...blogRoutes];
}
