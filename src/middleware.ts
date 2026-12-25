import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit } from "@/lib/security";

const ADMIN_COOKIE_NAME = "zmb_admin_session";
const LOCALE_COOKIE_NAME = "zmb_locale";

const COUNTRY_TO_LOCALE: Record<string, "fr" | "en" | "es" | "pt"> = {
  // Francophone
  FR: "fr", BE: "fr", CH: "fr", LU: "fr", MC: "fr", SN: "fr", CI: "fr",
  CM: "fr", CD: "fr", CG: "fr", GA: "fr", ML: "fr", BF: "fr", BJ: "fr",
  TG: "fr", NE: "fr", MG: "fr", MA: "fr", TN: "fr", DZ: "fr",
  // Anglophone (dont Zambie)
  ZM: "en", GB: "en", US: "en", CA: "en", AU: "en", NZ: "en", ZA: "en",
  NG: "en", GH: "en", KE: "en", UG: "en", TZ: "en", ZW: "en", BW: "en",
  NA: "en", IE: "en",
  // Hispanophone
  ES: "es", MX: "es", CO: "es", AR: "es", CL: "es", PE: "es",
  // Lusophone
  PT: "pt", BR: "pt", AO: "pt", MZ: "pt", CV: "pt",
};

function detectLocaleFromRequest(req: NextRequest): "fr" | "en" | "es" | "pt" {
  const acceptLang = (req.headers.get("accept-language") || "").toLowerCase();
  const primary = acceptLang.split(",")[0]?.trim().slice(0, 2);
  if (primary === "fr" || primary === "en" || primary === "es" || primary === "pt") {
    return primary;
  }

  const country = (
    req.headers.get("x-vercel-ip-country") ||
    req.headers.get("cf-ipcountry") ||
    ""
  ).toUpperCase();
  if (country && COUNTRY_TO_LOCALE[country]) {
    return COUNTRY_TO_LOCALE[country];
  }

  return "fr";
}

function getClientIP(req: NextRequest): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    req.headers.get("cf-connecting-ip") ||
    "unknown"
  );
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const ip = getClientIP(req);

  // ================================================================
  // 1. RATE LIMITING sur les routes sensibles
  // ================================================================
  const sensitiveRoutes = ["/api/auth/admin", "/api/payments", "/api/webhooks/stripe", "/api/admin"];
  const isSensitive = sensitiveRoutes.some((route) => pathname.startsWith(route));

  if (isSensitive) {
    const { allowed, remaining } = checkRateLimit(ip);
    if (!allowed) {
      return NextResponse.json(
        { error: "Trop de tentatives. Veuillez réessayer plus tard." },
        { status: 429, headers: { "Retry-After": "900" } }
      );
    }
  }

  // ================================================================
  // 2. PROTECTION DES ROUTES ADMIN
  // ================================================================
  if (pathname.startsWith("/api/admin") || pathname.startsWith("/zsadmin")) {
    const hasCookie = Boolean(req.cookies.get(ADMIN_COOKIE_NAME)?.value);
    if (!hasCookie) {
      if (pathname.startsWith("/api/admin")) {
        return NextResponse.json(
          { error: "Authentification requise." },
          { status: 401 }
        );
      }
      // Rediriger vers login pour les pages admin
      return NextResponse.redirect(new URL("/zsadmin", req.url));
    }
  }

  const res = NextResponse.next();

  // ================================================================
  // 3. HEADERS DE SÉCURITÉ RENFORCÉS
  // ================================================================
  res.headers.set("X-Frame-Options", "DENY");
  res.headers.set("X-Content-Type-Options", "nosniff");
  res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  res.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=(), payment=(), usb=()"
  );
  res.headers.set("X-XSS-Protection", "1; mode=block");
  res.headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  res.headers.set(
    "Content-Security-Policy",
    "default-src 'self'; " +
    "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://js.stripe.com https://www.google.com; " +
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; " +
    "img-src 'self' data: https:; " +
    "font-src 'self' https://fonts.gstatic.com https://fonts.googleapis.com; " +
    "connect-src 'self' https://api.stripe.com https://api.supabase.co; " +
    "frame-src https://js.stripe.com https://hooks.stripe.com; " +
    "base-uri 'self'; " +
    "form-action 'self';"
  );

  // ================================================================
  // 4. DÉTECTION LANGUE
  // ================================================================
  if (!req.cookies.get(LOCALE_COOKIE_NAME)?.value) {
    const detected = detectLocaleFromRequest(req);
    res.cookies.set(LOCALE_COOKIE_NAME, detected, {
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 180,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
    });
  }

  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|images/).*)"],
};
