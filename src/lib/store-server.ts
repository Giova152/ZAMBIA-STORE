import fs from "fs";
import path from "path";
import {
  createSeedStoreData,
  DEFAULT_STORE_SETTINGS,
  stripDemoSeedData,
} from "@/lib/seed-data";
import { getSupabaseAdminClient } from "@/lib/supabase";
import { AuditLog, Order, RuntimeStoreData, SupportTicket } from "@/types/store";

const DATA_DIR = path.join(process.cwd(), "data");
const STORE_PATH = path.join(DATA_DIR, "runtime-store.json");

// Cache mémoire court (15s) pour accélérer les lectures publiques sans re-interroger Supabase à chaque requête
let cachedStorePayload: RuntimeStoreData | null = null;
let cachedStoreAt = 0;
const STORE_CACHE_TTL_MS = 15_000;

function ensureLocalStoreFile(): RuntimeStoreData {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(STORE_PATH)) {
      const seed = createSeedStoreData();
      fs.writeFileSync(STORE_PATH, JSON.stringify(seed, null, 2), "utf-8");
      return seed;
    }
    const raw = fs.readFileSync(STORE_PATH, "utf-8");
    const parsed = JSON.parse(raw) as RuntimeStoreData;
    if (!parsed.settings) {
      parsed.settings = { ...DEFAULT_STORE_SETTINGS };
    }
    if (!Array.isArray(parsed.reviews)) {
      parsed.reviews = createSeedStoreData().reviews || [];
    }
    const cleaned = stripDemoSeedData(parsed);
    if (hasDemoSeedResidue(parsed, cleaned)) {
      writeStore(cleaned);
    }
    return cleaned;
  } catch {
    return createSeedStoreData();
  }
}

function hasDemoSeedResidue(
  before: RuntimeStoreData,
  after: RuntimeStoreData
): boolean {
  return (
    before.seedSanitizedAt !== after.seedSanitizedAt ||
    (before.orders?.length || 0) !== (after.orders?.length || 0) ||
    (before.tickets?.length || 0) !== (after.tickets?.length || 0) ||
    (before.users?.length || 0) !== (after.users?.length || 0) ||
    (before.auditLogs?.length || 0) !== (after.auditLogs?.length || 0) ||
    (before.socialQueue?.length || 0) !== (after.socialQueue?.length || 0) ||
    (before.reviews?.length || 0) !== (after.reviews?.length || 0)
  );
}

export function readStore(): RuntimeStoreData {
  return ensureLocalStoreFile();
}

export function writeStore(data: RuntimeStoreData): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(STORE_PATH, JSON.stringify(data, null, 2), "utf-8");
  } catch (err) {
    console.error("[ZAMBIA STORE] Failed to persist local store:", err);
  }
}

/**
 * Lecture asynchrone unifiée :
 * - Si Supabase service_role est configuré (production Vercel), lit depuis PostgreSQL `public.store_state`
 *   (initialisé automatiquement au premier accès).
 * - Sinon, bascule proprement sur `data/runtime-store.json` en local.
 */
export async function readStoreAsync(): Promise<RuntimeStoreData> {
  const sb = getSupabaseAdminClient();
  if (!sb) {
    return ensureLocalStoreFile();
  }

  if (cachedStorePayload && Date.now() - cachedStoreAt < STORE_CACHE_TTL_MS) {
    return structuredClone(cachedStorePayload);
  }

  try {
    const { data, error } = await sb
      .from("store_state")
      .select("payload")
      .eq("id", "main")
      .maybeSingle();

    if (error) {
      console.error("[Supabase] Erreur lecture store_state:", error.message);
      return ensureLocalStoreFile();
    }

    if (data?.payload) {
      const parsed = data.payload as RuntimeStoreData;
      if (!parsed.settings) parsed.settings = { ...DEFAULT_STORE_SETTINGS };
      if (!Array.isArray(parsed.reviews)) {
        parsed.reviews = createSeedStoreData().reviews || [];
      }
      const cleaned = stripDemoSeedData(parsed);
      if (hasDemoSeedResidue(parsed, cleaned)) {
        await sb
          .from("store_state")
          .upsert({
            id: "main",
            payload: cleaned,
            updated_at: new Date().toISOString(),
          })
          .then(() => undefined, () => undefined);
      }
      cachedStorePayload = structuredClone(cleaned);
      cachedStoreAt = Date.now();
      return cleaned;
    }

    // Premier démarrage : initialiser store_state dans Supabase
    const seed = createSeedStoreData();
    await sb.from("store_state").upsert({
      id: "main",
      payload: seed,
      updated_at: new Date().toISOString(),
    });
    return seed;
  } catch (err) {
    console.error("[Supabase] Fallback local sur erreur:", err);
    return ensureLocalStoreFile();
  }
}

/**
 * Écriture asynchrone unifiée dans Supabase `public.store_state` (et miroir local en dev).
 */
export async function writeStoreAsync(data: RuntimeStoreData): Promise<void> {
  cachedStorePayload = structuredClone(data);
  cachedStoreAt = Date.now();
  const sb = getSupabaseAdminClient();
  if (sb) {
    try {
      const { error } = await sb.from("store_state").upsert({
        id: "main",
        payload: data,
        updated_at: new Date().toISOString(),
      });
      if (error) {
        console.error("[Supabase] Erreur écriture store_state:", error.message);
      }
      // Miroir aussi dans store_settings
      await sb.from("store_settings").upsert({
        id: "default",
        data: data.settings,
        updated_at: new Date().toISOString(),
      });
    } catch (err) {
      console.error("[Supabase] Exception écriture store_state:", err);
    }
  }

  // En dev local, on écrit aussi sur disque (ignoré sur FS lecture seule Vercel)
  if (process.env.NODE_ENV !== "production" || !sb) {
    writeStore(data);
  }
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function asSupabaseUserId(userId?: string): string | null {
  return userId && UUID_RE.test(userId) ? userId : null;
}

/**
 * Garantit l'existence du profil Supabase pour un utilisateur Auth avant
 * d'écrire dans les tables relationnelles soumises aux clés étrangères.
 */
async function ensureSupabaseProfile(
  sb: NonNullable<ReturnType<typeof getSupabaseAdminClient>>,
  userId: string | null,
  email?: string,
  fullName?: string
): Promise<void> {
  if (!userId || !email) return;
  await sb
    .from("profiles")
    .upsert(
      {
        id: userId,
        email,
        full_name: fullName || email.split("@")[0],
        role: "client",
      },
      { onConflict: "id", ignoreDuplicates: true }
    )
    .then(() => undefined, () => undefined);
}

/**
 * Miroir relationnel d'une nouvelle commande dans `public.orders` + `public.order_items`
 * pour consultation directe dans le Table Editor de Supabase.
 */
export async function syncOrderToSupabase(order: Order): Promise<void> {
  const sb = getSupabaseAdminClient();
  if (!sb) return;
  try {
    const userId = asSupabaseUserId(order.userId);
    await ensureSupabaseProfile(sb, userId, order.customerEmail, order.customerName);
    const { data: inserted, error } = await sb
      .from("orders")
      .upsert(
        {
          reference: order.reference,
          user_id: userId,
          customer_name: order.customerName,
          customer_email: order.customerEmail,
          customer_phone: order.customerPhone || null,
          shipping_address: order.shippingAddress,
          subtotal_cents: order.subtotalCents,
          shipping_cents: order.shippingCents,
          discount_cents: order.discountCents,
          total_cents: order.totalCents,
          currency: order.currency,
          status: order.status,
          payment_method: order.paymentMethod,
          tracking_token: order.trackingToken,
          internal_notes: order.internalNotes,
          timeline: order.timeline,
        },
        { onConflict: "reference" }
      )
      .select("id")
      .single();

    if (error || !inserted) return;

    await sb.from("order_items").delete().eq("order_id", inserted.id);
    if (order.items.length > 0) {
      await sb.from("order_items").insert(
        order.items.map((item) => ({
          order_id: inserted.id,
          product_title: item.productTitle,
          sku: item.sku,
          options: {
            size: item.size,
            colorName: item.colorName,
            colorHex: item.colorHex,
            material: item.material,
            style: item.style,
            customPrintText: item.customPrintText,
          },
          quantity: item.quantity,
          unit_price_cents: item.unitPriceCents,
        }))
      );
    }
  } catch (err) {
    console.error("[Supabase] Erreur syncOrderToSupabase:", err);
  }
}

/**
 * Miroir relationnel d'un ticket SAV dans `public.support_tickets` + `public.support_messages`.
 */
export async function syncTicketToSupabase(ticket: SupportTicket): Promise<void> {
  const sb = getSupabaseAdminClient();
  if (!sb) return;
  try {
    const userId = asSupabaseUserId(ticket.userId);
    await ensureSupabaseProfile(sb, userId, ticket.requesterEmail, ticket.requesterName);
    const { data: inserted, error } = await sb
      .from("support_tickets")
      .upsert(
        {
          ticket_number: ticket.ticketNumber,
          order_reference: ticket.orderReference || null,
          user_id: userId,
          requester_name: ticket.requesterName,
          requester_email: ticket.requesterEmail,
          reason: ticket.reason,
          subject: ticket.subject,
          status: ticket.status,
        },
        { onConflict: "ticket_number" }
      )
      .select("id")
      .single();

    if (error || !inserted) return;

    await sb.from("support_messages").delete().eq("ticket_id", inserted.id);
    if (ticket.messages.length > 0) {
      await sb.from("support_messages").insert(
        ticket.messages.map((m) => ({
          ticket_id: inserted.id,
          sender_role: m.senderRole,
          sender_name: m.senderName,
          body: m.body,
          attachments: m.attachments || [],
        }))
      );
    }
  } catch (err) {
    console.error("[Supabase] Erreur syncTicketToSupabase:", err);
  }
}

export function appendAuditLog(
  data: RuntimeStoreData,
  log: Omit<AuditLog, "id" | "createdAt">
): void {
  data.auditLogs.unshift({
    ...log,
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    createdAt: new Date().toISOString(),
  });
  if (data.auditLogs.length > 200) {
    data.auditLogs = data.auditLogs.slice(0, 200);
  }
}

export function generateOrderReference(existingCount: number): string {
  const year = new Date().getFullYear();
  const num = 1043 + existingCount;
  return `ZMB-${year}-${num}`;
}

export function generateTicketNumber(existingCount: number): string {
  const year = new Date().getFullYear();
  const num = String(20 + existingCount).padStart(3, "0");
  return `SAV-${year}-${num}`;
}
