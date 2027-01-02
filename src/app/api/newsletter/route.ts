import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { appendAuditLog, readStoreAsync, writeStoreAsync } from "@/lib/store-server";
import { checkRateLimit, getClientIpFromHeaders } from "@/lib/security";

const NewsletterSchema = z.object({
  email: z.string().trim().email("Adresse e-mail invalide."),
  consent: z.literal(true, {
    errorMap: () => ({ message: "Veuillez accepter de recevoir la newsletter." }),
  }),
});

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIpFromHeaders(req.headers);
    if (!checkRateLimit(`newsletter:${ip}`, { max: 5, windowMs: 10 * 60 * 1000 }).allowed) {
      return NextResponse.json(
        { ok: false, error: "Trop de tentatives. Veuillez réessayer dans quelques minutes." },
        { status: 429 }
      );
    }

    const body = await req.json().catch(() => null);
    const parsed = NewsletterSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message || "Données invalides." },
        { status: 400 }
      );
    }

    const cleanEmail = parsed.data.email.toLowerCase();
    const store = await readStoreAsync();
    appendAuditLog(store, {
      actorEmail: cleanEmail,
      action: "newsletter.subscribed",
      entityType: "settings",
      entityId: `nl-${Date.now()}`,
      details: `Inscription newsletter : ${cleanEmail}`,
    });
    await writeStoreAsync(store);

    return NextResponse.json({ ok: true, email: cleanEmail });
  } catch (err) {
    console.error("[Newsletter] Erreur inscription:", err);
    return NextResponse.json(
      { ok: false, error: "Impossible d'enregistrer votre inscription pour le moment." },
      { status: 500 }
    );
  }
}
