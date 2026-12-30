import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  appendAuditLog,
  readStoreAsync,
  syncTicketToSupabase,
  writeStoreAsync,
} from "@/lib/store-server";
import {
  getAdminNotificationRecipients,
  sendSupportTicketClientReplyEmail,
} from "@/lib/email";
import { checkRateLimit, getClientIpFromHeaders } from "@/lib/security";

const ReplySchema = z.object({
  ticketNumber: z.string().min(3).max(40),
  email: z.string().email(),
  message: z.string().min(2).max(2000),
});

/**
 * Réponse d'un client à un ticket SAV existant.
 * Vérifie que l'e-mail correspond bien au demandeur du ticket.
 */
export async function POST(req: NextRequest) {
  const ip = getClientIpFromHeaders(req.headers);
  if (!checkRateLimit(`ticket-reply:${ip}`, { max: 12, windowMs: 10 * 60 * 1000 }).allowed) {
    return NextResponse.json(
      { error: "Trop de messages envoyés. Réessayez dans quelques minutes." },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const parsed = ReplySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Réponse invalide.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const store = await readStoreAsync();
    const ticket = store.tickets.find(
      (t) => t.ticketNumber.toUpperCase() === input.ticketNumber.trim().toUpperCase()
    );

    if (!ticket) {
      return NextResponse.json({ error: "Ticket introuvable." }, { status: 404 });
    }

    if (ticket.requesterEmail.toLowerCase() !== input.email.trim().toLowerCase()) {
      return NextResponse.json(
        { error: "L'adresse e-mail ne correspond pas à ce ticket." },
        { status: 403 }
      );
    }

    const now = new Date().toISOString();
    const replyBody = input.message.trim();

    ticket.messages.push({
      id: `msg-${Date.now()}`,
      senderRole: "client",
      senderName: ticket.requesterName,
      body: replyBody,
      createdAt: now,
    });
    // Une nouvelle réponse client rouvre le ticket s'il était résolu/clôturé
    if (ticket.status === "reponse_envoyee" || ticket.status === "cloture") {
      ticket.status = "en_cours";
    }
    ticket.updatedAt = now;

    appendAuditLog(store, {
      actorEmail: ticket.requesterEmail,
      action: "ticket.client_replied",
      entityType: "ticket",
      entityId: ticket.ticketNumber,
      details: `Nouvelle réponse client sur le ticket ${ticket.ticketNumber}`,
    });

    await writeStoreAsync(store);
    await syncTicketToSupabase(ticket);

    const staffRecipients = getAdminNotificationRecipients([
      store.settings.supportEmail,
      ...(store.staff || [])
        .filter((s) => s.active && s.role === "admin")
        .map((s) => s.email),
    ]);

    const adminEmailSent = await sendSupportTicketClientReplyEmail(
      ticket,
      replyBody,
      staffRecipients
    ).catch((err) => {
      console.error("[POST /api/tickets/reply] Erreur e-mail admin:", err);
      return false;
    });

    return NextResponse.json(
      { ticket, adminEmailSent },
      { status: 201 }
    );
  } catch (err) {
    console.error("[POST /api/tickets/reply]", err);
    return NextResponse.json({ error: "Erreur serveur SAV." }, { status: 500 });
  }
}
