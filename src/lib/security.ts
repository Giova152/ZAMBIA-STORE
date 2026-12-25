/**
 * Sécurité ZAMBIA STORE
 * Utilitaires de protection : rate limiting, validation, sanitization.
 */

/**
 * Rate limiter simple en mémoire (par IP).
 * À remplacer par Redis/Upstash en production à fort trafic.
 */
const attempts = new Map<string, { count: number; resetAt: number }>();

const MAX_ATTEMPTS = 10;
const WINDOW_MS = 15 * 60 * 1000; // 15 minutes

export function checkRateLimit(identifier: string): { allowed: boolean; remaining: number } {
  const now = Date.now();
  const entry = attempts.get(identifier);

  if (!entry || entry.resetAt < now) {
    attempts.set(identifier, { count: 1, resetAt: now + WINDOW_MS });
    return { allowed: true, remaining: MAX_ATTEMPTS - 1 };
  }

  if (entry.count >= MAX_ATTEMPTS) {
    return { allowed: false, remaining: 0 };
  }

  entry.count += 1;
  return { allowed: true, remaining: MAX_ATTEMPTS - entry.count };
}

export function resetRateLimit(identifier: string): void {
  attempts.delete(identifier);
}

/**
 * Sanitize une chaîne pour éviter les injections basiques (XSS, SQL-ish).
 * Ne remplace pas une validation serveur stricte (zod).
 */
export function sanitizeInput(input: string): string {
  return input
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
    .replace(/javascript:/gi, "")
    .replace(/on\w+=/gi, "")
    .trim();
}

/**
 * Vérifie qu'une clé Stripe est présente et a le bon préfixe.
 */
export function validateStripeKeys(): {
  hasPublishable: boolean;
  hasSecret: boolean;
  publishableKey: string | null;
  publishablePrefix: string | null;
  secretPrefix: string | null;
} {
  const publishable =
    process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ||
    process.env.STRIPE_PUBLISHABLE_KEY;
  const secret = process.env.STRIPE_SECRET_KEY;

  return {
    hasPublishable: Boolean(publishable && publishable.startsWith("pk_")),
    hasSecret: Boolean(secret && secret.startsWith("sk_")),
    publishableKey: publishable && publishable.startsWith("pk_") ? publishable : null,
    publishablePrefix: publishable ? publishable.slice(0, 8) : null,
    secretPrefix: secret ? secret.slice(0, 8) : null,
  };
}

/**
 * Masque une clé secrète pour les logs (affiche seulement les 4 derniers caractères).
 */
export function maskSecret(secret?: string | null): string {
  if (!secret) return "NON CONFIGURÉ";
  if (secret.length <= 8) return "****";
  return "****" + secret.slice(-4);
}
