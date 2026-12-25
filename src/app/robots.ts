import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://zambia-store.com";
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/zsadmin", "/api/", "/confirmation/"],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
