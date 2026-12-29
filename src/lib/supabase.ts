import { createClient, SupabaseClient } from "@supabase/supabase-js";

export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const mode = process.env.NEXT_PUBLIC_DATA_MODE;
  return Boolean(url && key && mode === "supabase");
}

let cachedClient: SupabaseClient | null = null;

export function getSupabaseBrowserClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  if (!cachedClient) {
    cachedClient = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );
  }
  return cachedClient;
}

export function getSupabaseAdminClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey || process.env.NEXT_PUBLIC_DATA_MODE !== "supabase") {
    return null;
  }
  return createClient(url, serviceKey, {
    auth: { persistSession: false },
  });
}

export function getRuntimeModeInfo() {
  const supabaseActive = isSupabaseConfigured();
  return {
    mode: supabaseActive ? ("supabase" as const) : ("demo" as const),
    paymentMode: process.env.PAYMENT_MODE || "sandbox",
    videoApiConnected: Boolean(process.env.VIDEO_PROVIDER_API_KEY),
    socialApiConnected: Boolean(process.env.SOCIAL_PUBLISH_WEBHOOK_URL),
    emailApiConnected: Boolean(
      process.env.RESEND_API_KEY || (process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD)
    ),
  };
}
