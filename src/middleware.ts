import { NextRequest, NextResponse } from "next/server";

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
  // 1. Langue préférée du navigateur (Accept-Language)
  const acceptLang = (req.headers.get("accept-language") || "").toLowerCase();
  const primary = acceptLang.split(",")[0]?.trim().slice(0, 2);
  if (primary === "fr" || primary === "en" || primary === "es" || primary === "pt") {
    return primary;
  }

  // 2. Pays détecté par l'hébergeur (Vercel / Cloudflare)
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

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Bloque immédiatement tout accès direct à /api/admin sans cookie de session signé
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

  // Détection automatique de la langue si aucun choix manuel n'est enregistré
  if (!req.cookies.get(LOCALE_COOKIE_NAME)?.value) {
    const detected = detectLocaleFromRequest(req);
    res.cookies.set(LOCALE_COOKIE_NAME, detected, {
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 180,
    });
  }

  res.headers.set("X-Frame-Options", "DENY");
  res.headers.set("X-Content-Type-Options", "nosniff");
  res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  res.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|images/).*)"],
};
