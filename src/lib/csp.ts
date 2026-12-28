/**
 * Construit les directives connect-src autorisant les APIs externes :
 * Stripe + Supabase (y compris le projet configuré via NEXT_PUBLIC_SUPABASE_URL).
 */
function getConnectSources(): string {
  const sources = [
    "'self'",
    "https://api.stripe.com",
    "https://*.supabase.co",
    "wss://*.supabase.co",
  ];

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  if (supabaseUrl) {
    try {
      const parsed = new URL(supabaseUrl);
      sources.push(parsed.origin);
      sources.push(`${parsed.protocol === "https:" ? "wss:" : "ws:"}//${parsed.host}`);
    } catch {
      // URL invalide : on garde les wildcards Supabase
    }
  }

  return Array.from(new Set(sources)).join(" ");
}

export function buildContentSecurityPolicy(): string {
  return (
    "default-src 'self'; " +
    "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://js.stripe.com https://www.google.com; " +
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; " +
    "img-src 'self' data: https:; " +
    "font-src 'self' https://fonts.gstatic.com https://fonts.googleapis.com; " +
    `connect-src ${getConnectSources()}; ` +
    "frame-src https://js.stripe.com https://hooks.stripe.com; " +
    "base-uri 'self'; " +
    "form-action 'self';"
  );
}
