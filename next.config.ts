import type { NextConfig } from "next";
import { buildContentSecurityPolicy } from "./src/lib/csp";

const nextConfig: NextConfig = {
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
