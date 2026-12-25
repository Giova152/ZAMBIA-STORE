import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { appendAuditLog, readStore, writeStore } from "@/lib/store-server";

const RetargetingSchema = z.object({
  email: z.string().email(),
  itemCount: z.number().int().min(1),
  subtotalCents: z.number().int().min(0),
  itemsSummary: z.string().max(400),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = RetargetingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "E-mail invalide." }, { status: 400 });
    }

    const store = readStore();
    appendAuditLog(store, {
      actorEmail: parsed.data.email,
      action: "retargeting.cart_reminder_opted_in",
      entityType: "settings",
      entityId: `cart-${Date.now()}`,
      details: `Relance panier abandonné (${parsed.data.itemCount} art., ${(
        parsed.data.subtotalCents / 100
      ).toFixed(2)} €) : ${parsed.data.itemsSummary}`,
    });
    writeStore(store);

    return NextResponse.json({ saved: true }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Erreur serveur." }, { status: 500 });
  }
}
