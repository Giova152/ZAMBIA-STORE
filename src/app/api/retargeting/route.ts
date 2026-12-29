import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { appendAuditLog, readStoreAsync, writeStoreAsync } from "@/lib/store-server";
import { sendCartReminderEmail } from "@/lib/email";
import { findActivePromoCode } from "@/lib/promo-codes";
import { checkRateLimit, getClientIpFromHeaders } from "@/lib/security";

const RetargetingSchema = z.object({
  email: z.string().email(),
  itemCount: z.number().int().min(1),
  subtotalCents: z.number().int().min(0),
  itemsSummary: z.string().max(400),
});

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIpFromHeaders(req.headers);
    if (!checkRateLimit(`retargeting:${ip}`, { max: 3, windowMs: 10 * 60 * 1000 }).allowed) {
      return NextResponse.json(
        { emailSent: false, error: "Trop de demandes de rappel. Veuillez réessayer plus tard." },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = RetargetingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "E-mail invalide." }, { status: 400 });
    }

    const store = await readStoreAsync();
    if (!store.settings.retargetingEnabled) {
      return NextResponse.json(
        { emailSent: false, error: "La relance panier est désactivée." },
        { status: 403 }
      );
    }
    appendAuditLog(store, {
      actorEmail: parsed.data.email,
      action: "retargeting.cart_reminder_opted_in",
      entityType: "settings",
      entityId: `cart-${Date.now()}`,
      details: `Relance panier abandonné (${parsed.data.itemCount} art., ${(
        parsed.data.subtotalCents / 100
      ).toFixed(2)} €) : ${parsed.data.itemsSummary}`,
    });
    await writeStoreAsync(store);
    const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
    let origin = req.nextUrl.origin;
    if (configuredSiteUrl) {
      try {
        origin = new URL(configuredSiteUrl).origin;
      } catch {
        origin = req.nextUrl.origin;
      }
    }

    const retargetingPromoCode =
      store.settings.retargetingPromoCode || "ZAMBIA10";
    const retargetingPromo = findActivePromoCode(
      store.settings.promoCodes,
      retargetingPromoCode
    );
    const emailResult = await sendCartReminderEmail(
      parsed.data.email,
      parsed.data.itemsSummary,
      parsed.data.subtotalCents,
      retargetingPromoCode,
      origin,
      retargetingPromo?.discountPercent ?? 10
    ).catch((err) => {
      console.error("[Email] Erreur relance panier:", err);
      return {
        ok: false,
        code: "email_network_error" as const,
        error: "Impossible d'envoyer l'e-mail de rappel. Réessayez dans quelques instants.",
      };
    });

    if (!emailResult.ok) {
      const status = emailResult.code === "email_not_configured" ? 503 : 502;
      return NextResponse.json(
        {
          saved: true,
          emailSent: false,
          code: emailResult.code,
          error: emailResult.error || "L'envoi de l'e-mail de rappel a échoué.",
        },
        { status }
      );
    }

    return NextResponse.json({ saved: true, emailSent: true }, { status: 201 });
  } catch {
    return NextResponse.json(
      { emailSent: false, error: "Erreur serveur. Veuillez réessayer." },
      { status: 500 }
    );
  }
}
