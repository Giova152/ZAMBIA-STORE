import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit } from "@/lib/security";
import { buildContentSecurityPolicy } from "@/lib/csp";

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
  // 0. PROTECTION CSRF (bloquer les mutations /api/* cross-origin hors webhooks)
  // ================================================================
  const isWebhook = pathname.startsWith("/api/webhooks/");
  const isMutation =
    pathname.startsWith("/api/") &&
    !isWebhook &&
    req.method !== "GET" &&
    req.method !== "HEAD" &&
    req.method !== "OPTIONS";

  if (isMutation) {
    const originHeader = req.headers.get("origin");
    if (originHeader) {
      try {
        const originHost = new URL(originHeader).host.toLowerCase();
        const requestHost = (
          req.headers.get("x-forwarded-host") ||
          req.headers.get("host") ||
          ""
        )
          .split(",")[0]
          .trim()
          .toLowerCase();
        if (requestHost && originHost !== requestHost) {
          return NextResponse.json(
            { error: "Origine de requête non autorisée." },
            { status: 403 }
          );
        }
      } catch {
        return NextResponse.json(
          { error: "En-tête d'origine invalide." },
          { status: 403 }
        );
      }
    }
  }

  // ================================================================
  // 1. RATE LIMITING ciblé (auth back-office + mutations de paiement)
  //    Ne jamais limiter les GET de polling FeexPay ni les appels admin
  //    authentifiés (sinon le back-office se bloque après 10 actions).
  // ================================================================
  const isAdminAuth = pathname.startsWith("/api/auth/admin");
  const isPaymentMutation =
    pathname.startsWith("/api/payments") && req.method !== "GET";

  if (isAdminAuth || isPaymentMutation) {
    const scope = isAdminAuth ? "auth-admin" : "payments";
    const { allowed } = checkRateLimit(`${scope}:${ip}`, {
      max: isAdminAuth ? 10 : 20,
      windowMs: 15 * 60 * 1000,
    });
    if (!allowed) {
      return NextResponse.json(
        { error: "Trop de tentatives. Veuillez réessayer plus tard." },
        { status: 429, headers: { "Retry-After": "900" } }
      );
    }
  }

  // ================================================================
  // 2. PROTECTION DES ROUTES API ADMIN (la page /zsadmin gère son écran de login)
  // ================================================================
  if (pathname.startsWith("/api/admin")) {
    const hasCookie = Boolean(req.cookies.get(ADMIN_COOKIE_NAME)?.value);
    if (!hasCookie) {
      return NextResponse.json(
        { error: "Authentification requise." },
        { status: 401 }
      );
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
  res.headers.set("Cross-Origin-Opener-Policy", "same-origin");
  res.headers.set("X-Permitted-Cross-Domain-Policies", "none");
  res.headers.set("Content-Security-Policy", buildContentSecurityPolicy());

  // ================================================================
  // 4. DÉTECTION LANGUE
  // ================================================================
  if (!req.cookies.get(LOCALE_COOKIE_NAME)?.value) {
    const detected = detectLocaleFromRequest(req);
    res.cookies.set(LOCALE_COOKIE_NAME, detected, {
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 180,
      httpOnly: false,
      secure: process.env.NODE_ENV === "production" && req.nextUrl.protocol === "https:",
    });
  }

  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|images/).*)"],
};
