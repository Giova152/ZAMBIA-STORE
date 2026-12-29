import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  ADMIN_COOKIE_NAME,
  createAdminSessionToken,
  getAdminSessionFromRequest,
} from "@/lib/auth-session";
import { readStoreAsync } from "@/lib/store-server";
import { verifyStaffPassword } from "@/lib/staff-auth";
import { isStaffRole } from "@/lib/admin-roles";
import type { StaffRole } from "@/types/store";

const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(4).max(128),
});

const attempts = new Map<string, { count: number; resetAt: number }>();

export async function GET(req: NextRequest) {
  const session = getAdminSessionFromRequest(req);
  if (!session) {
    return NextResponse.json({ authenticated: false, user: null }, { status: 200 });
  }
  return NextResponse.json({
    authenticated: true,
    user: {
      id: session.id,
      email: session.email,
      fullName: session.fullName,
      role: session.role,
    },
  });
}

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for") || "local";
  const now = Date.now();
  const entry = attempts.get(ip);
  if (entry && entry.resetAt > now && entry.count >= 8) {
    return NextResponse.json(
      { error: "Trop de tentatives. Veuillez réessayer dans quelques minutes." },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const parsed = LoginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Identifiants invalides." }, { status: 400 });
    }

    const email = parsed.data.email.trim().toLowerCase();
    const password = parsed.data.password;

    const isProduction = process.env.NODE_ENV === "production";
    const adminEmail = (
      process.env.ADMIN_EMAIL?.trim() ||
      (isProduction ? "" : "admin@zambia-store.com")
    ).toLowerCase();
    const adminPassword =
      process.env.ADMIN_PASSWORD?.trim() ||
      (isProduction ? "" : "ZambiaAdmin2026!");
    const editorEmail = (
      process.env.EDITOR_EMAIL?.trim() ||
      (isProduction ? "" : "contenu@zambia-store.com")
    ).toLowerCase();
    const editorPassword =
      process.env.EDITOR_PASSWORD?.trim() ||
      (isProduction ? "" : "ZambiaEditor2026!");

    if (isProduction && (!adminEmail || !adminPassword)) {
      console.error(
        "[Auth] ADMIN_EMAIL / ADMIN_PASSWORD non configurés en production."
      );
    }

    let matchedUser: {
      id: string;
      fullName: string;
      email: string;
      role: StaffRole;
    } | null = null;

    if (adminEmail && adminPassword && email === adminEmail && password === adminPassword) {
      matchedUser = {
        id: "usr-admin-1",
        fullName: "Administrateur ZAMBIA STORE",
        email: adminEmail,
        role: "admin",
      };
    } else if (editorEmail && editorPassword && email === editorEmail && password === editorPassword) {
      matchedUser = {
        id: "usr-editor-1",
        fullName: "Gestionnaire de contenu",
        email: editorEmail,
        role: "content_manager",
      };
    } else {
      // Vérifier les collaborateurs ajoutés depuis /zsadmin?tab=audit
      const store = await readStoreAsync();
      const member = (store.staff || []).find(
        (m) => m.email.toLowerCase() === email && m.active
      );
      if (
        member &&
        isStaffRole(member.role) &&
        verifyStaffPassword(password, member.passwordHash)
      ) {
        matchedUser = {
          id: member.id,
          fullName: member.fullName,
          email: member.email,
          role: member.role,
        };
      }
    }

    if (!matchedUser) {
      const nextCount = entry && entry.resetAt > now ? entry.count + 1 : 1;
      attempts.set(ip, { count: nextCount, resetAt: now + 5 * 60 * 1000 });
      return NextResponse.json(
        { error: "E-mail ou mot de passe incorrect." },
        { status: 401 }
      );
    }

    attempts.delete(ip);
    let token: string;
    try {
      token = createAdminSessionToken(matchedUser);
    } catch {
      return NextResponse.json(
        {
          error:
            "SESSION_SECRET est manquante côté serveur. Contactez l'administrateur technique.",
        },
        { status: 503 }
      );
    }
    const res = NextResponse.json({ authenticated: true, user: matchedUser });
    res.cookies.set(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production" && req.nextUrl.protocol === "https:",
      path: "/",
      maxAge: 60 * 60 * 12,
    });
    return res;
  } catch {
    return NextResponse.json({ error: "Erreur d'authentification." }, { status: 500 });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ authenticated: false });
  res.cookies.set(ADMIN_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return res;
}
