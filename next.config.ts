import type { NextConfig } from "next";
import { buildContentSecurityPolicy } from "./src/lib/csp";

const nextConfig: NextConfig = {
  env: {
    // Année de build : sert d'état initial d'hydratation pour les affichages
    // d'année dynamiques (mis à jour côté navigateur au passage à la nouvelle année).
    NEXT_PUBLIC_BUILD_YEAR: String(new Date().getFullYear()),
  },
  images: {
    // Optimisation automatique des images activée (WebP, compression, resize)
    // Toutes les images sont stockées localement dans /public/images
    remotePatterns: [
      {
        protocol: "https",
        hostname: "zambia-store-one.vercel.app",
        port: "",
        pathname: "/**",
      },
    ],
  },
  async headers() {
    return [
      {
        source: "/images/(.*)",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        source: "/(.*)",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-XSS-Protection", value: "1; mode=block" },
          {
            key: "Strict-Transport-Security",
            value: "max-age=31536000; includeSubDomains",
          },
          {
            key: "Permissions-Policy",
            value:
              "camera=(), microphone=(), geolocation=(), payment=(), usb=(), magnetometer=(), gyroscope=()",
          },
          {
            key: "Content-Security-Policy",
            value: buildContentSecurityPolicy(),
          },
        ],
      },
    ];
  },
};

export default nextConfig;
