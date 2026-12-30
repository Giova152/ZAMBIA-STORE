import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { getSupabaseAdminClient } from "@/lib/supabase";
import { checkRateLimit, getClientIpFromHeaders } from "@/lib/security";
import { sendPasswordResetEmail, sendWelcomeCustomerEmail } from "@/lib/email";
import type { ShippingAddress, StoreUser } from "@/types/store";

const CustomerAuthSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("signup"),
    fullName: z.string().trim().min(2, "Le nom complet doit contenir au moins 2 caractères.").max(120),
    email: z.string().trim().email("Adresse e-mail invalide."),
    password: z.string().min(6, "Le mot de passe doit contenir au moins 6 caractères.").max(128),
    phone: z.string().trim().max(40).optional(),
  }),
  z.object({
    action: z.literal("login"),
    email: z.string().trim().email("Adresse e-mail invalide."),
    password: z.string().min(1, "Le mot de passe est requis.").max(128),
  }),
  z.object({
    action: z.literal("reset"),
    email: z.string().trim().email("Adresse e-mail invalide."),
  }),
]);

function getServerAnonClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey || process.env.NEXT_PUBLIC_DATA_MODE !== "supabase") {
    return null;
  }
  return createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function getRequestOrigin(req: NextRequest): string {
  const envUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (envUrl) return envUrl.replace(/\/+$/, "");
  const origin = req.headers.get("origin");
  if (origin && /^https?:\/\//i.test(origin)) return origin.replace(/\/+$/, "");
  const host = req.headers.get("host");
  if (host) return `https://${host}`;
  return "https://zambia-store-one.vercel.app";
}

function raceWithTimeout<T>(promise: Promise<T>, ms: number): Promise<T | undefined> {
  return Promise.race([
    promise,
    new Promise<undefined>((resolve) => setTimeout(() => resolve(undefined), ms)),
  ]);
}

export async function POST(req: NextRequest) {
  const ip = getClientIpFromHeaders(req.headers);
  const limit = checkRateLimit(`customer-auth:${ip}`, {
    max: 20,
    windowMs: 15 * 60 * 1000,
  });

  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, error: "Trop de tentatives. Veuillez réessayer dans quelques minutes." },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Requête invalide." }, { status: 400 });
  }

  const parsed = CustomerAuthSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message || "Données invalides.";
    return NextResponse.json({ ok: false, error: firstIssue }, { status: 400 });
  }

  const sbAdmin = getSupabaseAdminClient();
  const sbAnon = getServerAnonClient();
  if (!sbAdmin || !sbAnon) {
    return NextResponse.json(
      { ok: false, error: "Service d'authentification momentanément indisponible." },
      { status: 503 }
    );
  }

  const payload = parsed.data;
  const siteUrl = getRequestOrigin(req);

  try {
    if (payload.action === "signup") {
      const cleanEmail = payload.email.toLowerCase();
      const cleanName = payload.fullName;
      const cleanPhone = payload.phone || undefined;

      const { data: created, error: createError } = await sbAdmin.auth.admin.createUser({
        email: cleanEmail,
        password: payload.password,
        email_confirm: true,
        user_metadata: {
          full_name: cleanName,
          phone: cleanPhone || "",
        },
      });

      if (createError) {
        const msg = createError.message.toLowerCase();
        if (
          msg.includes("already registered") ||
          msg.includes("already exists") ||
          msg.includes("duplicate")
        ) {
          return NextResponse.json(
            {
              ok: false,
              error: "Un compte existe déjà avec cette adresse e-mail. Connectez-vous.",
            },
            { status: 409 }
          );
        }
        return NextResponse.json(
          { ok: false, error: "Impossible de créer le compte pour le moment. Réessayez." },
          { status: 400 }
        );
      }

      const authUser = created.user;
      await sbAdmin
        .from("profiles")
        .upsert(
          {
            id: authUser.id,
            email: cleanEmail,
            full_name: cleanName,
            phone: cleanPhone || null,
            role: "client",
          },
          { onConflict: "id" }
        )
        .then(() => undefined, () => undefined);

      // Envoi de l'e-mail de bienvenue sans jamais bloquer l'inscription
      await raceWithTimeout(
        sendWelcomeCustomerEmail(cleanEmail, cleanName, siteUrl).catch(() => undefined),
        3500
      );

      // Ouverture immédiate de la session côté serveur
      const { data: signInData } = await sbAnon.auth.signInWithPassword({
        email: cleanEmail,
        password: payload.password,
      });

      const user: StoreUser = {
        id: authUser.id,
        fullName: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        role: "client",
        addresses: [],
        createdAt: authUser.created_at || new Date().toISOString(),
      };

      return NextResponse.json({
        ok: true,
        needsEmailConfirmation: false,
        user,
        session: signInData.session
          ? {
              access_token: signInData.session.access_token,
              refresh_token: signInData.session.refresh_token,
            }
          : null,
      });
    }

    if (payload.action === "login") {
      const cleanEmail = payload.email.toLowerCase();
      const { data: signInData, error: signInError } = await sbAnon.auth.signInWithPassword({
        email: cleanEmail,
        password: payload.password,
      });

      if (signInError || !signInData.user || !signInData.session) {
        const msg = (signInError?.message || "").toLowerCase();
        if (msg.includes("email not confirmed")) {
          return NextResponse.json(
            {
              ok: false,
              error: "Veuillez confirmer votre e-mail via le lien reçu avant de vous connecter.",
            },
            { status: 403 }
          );
        }
        return NextResponse.json(
          { ok: false, error: "E-mail ou mot de passe incorrect." },
          { status: 401 }
        );
      }

      const authUser = signInData.user;
      const meta = (authUser.user_metadata || {}) as Record<string, unknown>;
      let fullName = typeof meta.full_name === "string" ? meta.full_name : "";
      let phone = typeof meta.phone === "string" && meta.phone ? meta.phone : undefined;
      let addresses: ShippingAddress[] = [];

      const { data: profile } = await sbAdmin
        .from("profiles")
        .select("full_name, phone, addresses")
        .eq("id", authUser.id)
        .maybeSingle();

      if (profile) {
        if (profile.full_name) fullName = profile.full_name;
        if (profile.phone) phone = profile.phone;
        if (Array.isArray(profile.addresses)) {
          addresses = profile.addresses as ShippingAddress[];
        }
      } else if (authUser.email) {
        await sbAdmin
          .from("profiles")
          .upsert(
            {
              id: authUser.id,
              email: authUser.email,
              full_name: fullName || authUser.email.split("@")[0],
              phone: phone || null,
              role: "client",
            },
            { onConflict: "id", ignoreDuplicates: true }
          )
          .then(() => undefined, () => undefined);
      }

      const user: StoreUser = {
        id: authUser.id,
        fullName: fullName || authUser.email?.split("@")[0] || "Client ZAMBIA",
        email: authUser.email || cleanEmail,
        phone,
        role: "client",
        addresses,
        createdAt: authUser.created_at || new Date().toISOString(),
      };

      return NextResponse.json({
        ok: true,
        user,
        session: {
          access_token: signInData.session.access_token,
          refresh_token: signInData.session.refresh_token,
        },
      });
    }

    // action === "reset"
    const cleanEmail = payload.email.toLowerCase();
    const { data: linkData } = await sbAdmin.auth.admin.generateLink({
      type: "recovery",
      email: cleanEmail,
      options: {
        redirectTo: `${siteUrl}/compte`,
      },
    });

    const actionLink = linkData?.properties?.action_link;
    if (actionLink) {
      await raceWithTimeout(
        sendPasswordResetEmail(cleanEmail, actionLink).catch(() => undefined),
        5000
      );
    }

    // Toujours répondre ok: true pour éviter l'énumération des comptes
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[customer-auth] error:", err instanceof Error ? err.message : err);
    return NextResponse.json(
      {
        ok: false,
        error: "Délai dépassé lors de la connexion au serveur. Veuillez réessayer.",
      },
      { status: 504 }
    );
  }
}
