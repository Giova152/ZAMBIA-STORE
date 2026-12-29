import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  appendAuditLog,
  generateTicketNumber,
  readStoreAsync,
  syncTicketToSupabase,
  writeStoreAsync,
} from "@/lib/store-server";
import { sendSupportTicketEmail } from "@/lib/email";
import { checkRateLimit, getClientIpFromHeaders } from "@/lib/security";
import { SupportTicket } from "@/types/store";

const ALLOWED_MIME = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
const MAX_FILE_BYTES = 2 * 1024 * 1024; // 2 Mo max par pièce jointe

const CreateTicketSchema = z.object({
  orderReference: z.string().max(40).optional(),
  userId: z.string().optional(),
  requesterName: z.string().min(2).max(100),
  requesterEmail: z.string().email(),
  reason: z.enum([
    "taille_echange",
    "livraison",
    "qualite_produit",
    "personnalisation",
    "autre",
  ]),
  subject: z.string().min(4).max(160),
  message: z.string().min(10).max(2000),
  attachments: z
    .array(
      z.object({
        name: z.string().min(1).max(140),
        sizeBytes: z.number().int().min(1).max(MAX_FILE_BYTES),
        mimeType: z.enum(ALLOWED_MIME as [string, ...string[]]),
      })
    )
    .max(3)
    .optional(),
  websiteHoneypot: z.string().max(0).optional(),
});

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const email = searchParams.get("email")?.trim().toLowerCase();
  const ticketNumber = searchParams.get("ticketNumber")?.trim().toUpperCase();

  if (!ticketNumber || !email) {
    return NextResponse.json(
      {
        error:
          "Le numéro de ticket et l'adresse e-mail de la demande sont requis.",
      },
      { status: 400 }
    );
  }

  const store = await readStoreAsync();
  const ticket = store.tickets.find(
    (t) =>
      t.ticketNumber.toUpperCase() === ticketNumber &&
      t.requesterEmail.toLowerCase() === email
  );
  if (!ticket) {
    return NextResponse.json({ error: "Ticket introuvable." }, { status: 404 });
  }
  return NextResponse.json({ ticket });
}

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIpFromHeaders(req.headers);
    if (!checkRateLimit(`ticket-create:${ip}`, { max: 8, windowMs: 10 * 60 * 1000 }).allowed) {
      return NextResponse.json(
        { error: "Trop de demandes SAV envoyées. Veuillez réessayer dans quelques minutes." },
        { status: 429 }
      );
    }
    const body = await req.json();
    const parsed = CreateTicketSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Formulaire SAV invalide.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const input = parsed.data;
    // Référence commande obligatoire pour échange / livraison / qualité
    if (
      ["taille_echange", "livraison", "qualite_produit"].includes(input.reason) &&
      !input.orderReference?.trim()
    ) {
      return NextResponse.json(
        { error: "La référence de commande est obligatoire pour ce motif." },
        { status: 400 }
      );
    }

    const store = await readStoreAsync();
    const now = new Date().toISOString();
    const ticketNumber = generateTicketNumber(store.tickets.length);

    const ticket: SupportTicket = {
      id: `tkt-${Date.now()}`,
      ticketNumber,
      orderReference: input.orderReference?.trim().toUpperCase() || undefined,
      userId: input.userId,
      requesterName: input.requesterName,
      requesterEmail: input.requesterEmail,
      reason: input.reason,
      subject: input.subject,
      status: "nouveau",
      messages: [
        {
          id: `msg-${Date.now()}`,
          senderRole: "client",
          senderName: input.requesterName,
          body: input.message,
          attachments: input.attachments,
          createdAt: now,
        },
      ],
      createdAt: now,
      updatedAt: now,
    };

    store.tickets.unshift(ticket);
    appendAuditLog(store, {
      actorEmail: input.requesterEmail,
      action: "ticket.created",
      entityType: "ticket",
      entityId: ticket.ticketNumber,
      details: `Nouveau ticket SAV (${input.reason}) : ${input.subject}`,
    });
    await writeStoreAsync(store);
    await syncTicketToSupabase(ticket);
    await sendSupportTicketEmail(ticket, "created").catch((err) =>
      console.error("[Email] Erreur accusé SAV:", err)
    );

    return NextResponse.json({ ticket }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/tickets]", err);
    return NextResponse.json({ error: "Erreur serveur SAV." }, { status: 500 });
  }
}
