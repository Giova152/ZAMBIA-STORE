import type { NextConfig } from "next";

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
            value:
              "default-src 'self'; " +
              "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://js.stripe.com https://www.google.com; " +
              "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; " +
              "img-src 'self' data: https:; " +
              "font-src 'self' https://fonts.gstatic.com https://fonts.googleapis.com; " +
              "connect-src 'self' https://api.stripe.com https://api.supabase.co; " +
              "frame-src https://js.stripe.com https://hooks.stripe.com; " +
              "base-uri 'self'; " +
              "form-action 'self';"
          },
        ],
      },
    ];
  },
};

export default nextConfig;
