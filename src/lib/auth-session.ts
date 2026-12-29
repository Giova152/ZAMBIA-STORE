import crypto from "crypto";
import { NextRequest } from "next/server";
import { isStaffRole } from "@/lib/admin-roles";
import type { StaffRole } from "@/types/store";

export const ADMIN_COOKIE_NAME = "zmb_admin_session";
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 heures

export interface AdminSessionPayload {
  id: string;
  email: string;
  fullName: string;
  role: StaffRole;
  exp: number;
}

function getSessionSecret(): string | null {
  const explicit = process.env.SESSION_SECRET?.trim();
  if (explicit) return explicit;

  const serviceRole = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (serviceRole) return serviceRole;

  if (process.env.NODE_ENV === "production") {
    console.error(
      "[Auth] SESSION_SECRET manquante en production : sessions back-office désactivées."
    );
    return null;
  }

  return "zambia-store-local-dev-secret-change-in-production-2026";
}

function sign(data: string): string | null {
  const secret = getSessionSecret();
  if (!secret) return null;
  return crypto.createHmac("sha256", secret).update(data).digest("base64url");
}

export function createAdminSessionToken(
  user: Omit<AdminSessionPayload, "exp">
): string {
  const payload: AdminSessionPayload = {
    ...user,
    exp: Date.now() + SESSION_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf-8").toString("base64url");
  const signature = sign(encoded);
  if (!signature) {
    throw new Error("SESSION_SECRET manquante pour signer la session.");
  }
  return `${encoded}.${signature}`;
}

export function verifyAdminSessionToken(token?: string | null): AdminSessionPayload | null {
  if (!token || !token.includes(".")) return null;
  const [encoded, signature] = token.split(".");
  if (!encoded || !signature) return null;

  const expected = sign(encoded);
  if (!expected) return null;
  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;

  try {
    const payload = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf-8")
    ) as AdminSessionPayload;
    if (!payload.exp || payload.exp < Date.now()) return null;
    if (!isStaffRole(payload.role)) return null;
    return payload;
  } catch {
    return null;
  }
}

export function getAdminSessionFromRequest(req: NextRequest): AdminSessionPayload | null {
  const token = req.cookies.get(ADMIN_COOKIE_NAME)?.value;
  return verifyAdminSessionToken(token);
}
