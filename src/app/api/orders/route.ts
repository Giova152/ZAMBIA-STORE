import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import {
  appendAuditLog,
  generateOrderReference,
  readStoreAsync,
  syncOrderToSupabase,
  writeStoreAsync,
} from "@/lib/store-server";
import { getSupabaseAdminClient, isSupabaseConfigured } from "@/lib/supabase";
import { sendOrderConfirmationEmails } from "@/lib/email";
import { calculateDiscountCents, calculateShippingCents } from "@/lib/format";
import { Order, OrderItem } from "@/types/store";

const CreateOrderSchema = z.object({
  userId: z.string().optional(),
  customerName: z.string().min(2, "Nom requis").max(120),
  customerEmail: z.string().email("E-mail invalide"),
  customerPhone: z.string().max(40).optional(),
  shippingAddress: z.object({
    fullName: z.string().min(2).max(120),
    line1: z.string().min(3, "Adresse requise").max(180),
    line2: z.string().max(120).optional(),
    postalCode: z.string().min(2).max(20),
    city: z.string().min(2).max(80),
    country: z.string().min(2).max(80),
  }),
  items: z
    .array(
      z.object({
        variantId: z.string().min(1),
        quantity: z.number().int().min(1).max(50),
        customPrintText: z.string().max(18).optional(),
      })
    )
    .min(1, "Le panier ne peut pas être vide"),
  promoCode: z.string().max(30).optional(),
  paymentMethod: z
    .enum([
      "stripe",
      "feexpay_momo",
      "demo_sandbox",
      "mobile_money_demo",
      "bank_transfer_demo",
    ])
    .default("stripe"),
  paymentIntentId: z.string().max(120).optional(),
  stripePaymentIntentId: z.string().max(120).optional(),
  feexpayReference: z.string().max(120).optional(),
  purchaseMotivation: z
    .enum([
      "style_quotidien",
      "cadeau",
      "qualite_matiere",
      "edition_limitee",
      "decouverte_marque",
    ])
    .optional(),
  consumerAnswer: z
    .object({
      motivation: z.enum([
        "style_quotidien",
        "cadeau",
        "qualite_matiere",
        "edition_limitee",
        "decouverte_marque",
      ]),
      note: z.string().max(240).optional(),
      consentGiven: z.literal(true),
    })
    .optional(),
  websiteHoneypot: z.string().max(0).optional(),
});

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const reference = searchParams.get("reference")?.trim().toUpperCase();
  const email = searchParams.get("email")?.trim().toLowerCase();
  const token = searchParams.get("token")?.trim();
  const userId = searchParams.get("userId")?.trim();

  const store = await readStoreAsync();

  if (token) {
    const order = store.orders.find((o) => o.trackingToken === token);
    if (!order) {
      return NextResponse.json({ error: "Commande introuvable." }, { status: 404 });
    }
    return NextResponse.json({ order });
  }

  if (reference && email) {
    const order = store.orders.find(
      (o) =>
        o.reference.toUpperCase() === reference &&
        o.customerEmail.toLowerCase() === email
    );
    if (!order) {
      return NextResponse.json(
        { error: "Aucune commande trouvée pour cette référence et cet e-mail." },
        { status: 404 }
      );
    }
    return NextResponse.json({ order });
  }

  if (userId || email) {
    // En production Supabase, on exige un jeton de session valide :
    // un client ne peut consulter que ses propres commandes.
    if (isSupabaseConfigured()) {
      const authHeader = req.headers.get("authorization") || "";
      const token = authHeader.replace(/^Bearer\s+/i, "").trim();
      if (!token) {
        return NextResponse.json(
          { error: "Authentification requise pour consulter vos commandes." },
          { status: 401 }
        );
      }

      const serviceClient = getSupabaseAdminClient();
      const authClient =
        serviceClient ??
        createClient(
          process.env.NEXT_PUBLIC_SUPABASE_URL!,
          process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
          { auth: { persistSession: false, autoRefreshToken: false } }
        );
      const { data: userData, error: userError } = await authClient.auth.getUser(token);
      const verifiedUser = userData?.user;
      if (userError || !verifiedUser) {
        return NextResponse.json(
          { error: "Session expirée. Veuillez vous reconnecter." },
          { status: 401 }
        );
      }

      const verifiedEmail = (verifiedUser.email || "").toLowerCase();
      const orders = store.orders.filter(
        (o) =>
          o.userId === verifiedUser.id ||
          (verifiedEmail && o.customerEmail.toLowerCase() === verifiedEmail)
      );
      return NextResponse.json({ orders });
    }

    // Mode démo local (sans Supabase Auth)
    const orders = store.orders.filter(
      (o) =>
        (userId && o.userId === userId) ||
        (email && o.customerEmail.toLowerCase() === email)
    );
    return NextResponse.json({ orders });
  }

  return NextResponse.json(
    { error: "Paramètres requis : reference + email, token, ou userId." },
    { status: 400 }
  );
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = CreateOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Données de commande invalides.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const store = await readStoreAsync();
    const orderItems: OrderItem[] = [];

    // Validate stock & recalculate prices server-side
    for (const item of input.items) {
      const variant = store.variants.find((v) => v.id === item.variantId);
      if (!variant || variant.status === "disabled") {
        return NextResponse.json(
          { error: `Variante introuvable ou désactivée (${item.variantId}).` },
          { status: 400 }
        );
      }
      if (variant.stock < item.quantity) {
        return NextResponse.json(
          {
            error: `Stock insuffisant pour la variante ${variant.sku} (${variant.stock} restant).`,
          },
          { status: 409 }
        );
      }
      const product = store.products.find((p) => p.id === variant.productId);
      const color = store.colors.find((c) => c.id === variant.colorId);
      if (!product || !color) {
        return NextResponse.json(
          { error: "Produit ou couleur associée introuvable." },
          { status: 400 }
        );
      }

      const customText = item.customPrintText?.trim() || "";
      const hasBadge = customText.includes("Écusson");
      const hasFlocage = customText.replace("Écusson", "").replace("+", "").trim().length > 0;
      const customFee =
        (hasFlocage ? store.settings.flocageFeeCents : 0) +
        (hasBadge ? store.settings.badgeFeeCents : 0);
      orderItems.push({
        productId: product.id,
        variantId: variant.id,
        productTitle: product.title,
        sku: variant.sku,
        size: variant.size,
        colorName: color.commercialName,
        colorHex: color.hexCode,
        material: variant.material,
        style: variant.style,
        customPrintText: item.customPrintText?.trim() || undefined,
        quantity: item.quantity,
        unitPriceCents: variant.priceCents + customFee,
      });
    }

    // Decrement variant stock
    for (const item of input.items) {
      const variant = store.variants.find((v) => v.id === item.variantId)!;
      variant.stock = Math.max(0, variant.stock - item.quantity);
      if (variant.stock === 0) {
        variant.status = "out_of_stock";
      }
    }

    const subtotalCents = orderItems.reduce(
      (sum, i) => sum + i.unitPriceCents * i.quantity,
      0
    );
    const codeUpper = (input.promoCode || "").trim().toUpperCase();
    const matchedPromo = store.settings.promoCodes.find(
      (p) => p.active && p.code.toUpperCase() === codeUpper
    );
    const discountCents = matchedPromo
      ? Math.round((subtotalCents * matchedPromo.discountPercent) / 100)
      : calculateDiscountCents(subtotalCents, input.promoCode);
    const afterDiscount = subtotalCents - discountCents;
    const shippingCents =
      afterDiscount === 0
        ? 0
        : afterDiscount >= store.settings.freeShippingThresholdCents
        ? 0
        : store.settings.standardShippingCents ?? calculateShippingCents(afterDiscount);
    const totalCents = Math.max(0, afterDiscount + shippingCents);

    const now = new Date().toISOString();
    const reference = generateOrderReference(store.orders.length);
    const trackingToken = `trk-${Date.now().toString(36)}-${Math.random()
      .toString(36)
      .slice(2, 8)}`;

    const initialStatus =
      input.paymentMethod === "bank_transfer_demo" ? "en_attente_paiement" : "payee";

    const newOrder: Order = {
      id: `ord-${Date.now()}`,
      reference,
      trackingToken,
      userId: input.userId,
      customerName: input.customerName,
      customerEmail: input.customerEmail,
      customerPhone: input.customerPhone,
      shippingAddress: input.shippingAddress,
      items: orderItems,
      subtotalCents,
      shippingCents,
      discountCents,
      promoCode: discountCents > 0 ? input.promoCode?.trim().toUpperCase() : undefined,
      totalCents,
      currency: "EUR",
      status: initialStatus,
      paymentMethod: input.paymentMethod,
      paymentRef:
        input.feexpayReference ||
        input.stripePaymentIntentId ||
        input.paymentIntentId ||
        `ZMB-PAY-${Math.floor(100000 + Math.random() * 900000)}`,
      purchaseMotivation:
        input.purchaseMotivation || input.consumerAnswer?.motivation,
      consumerAnswer: input.consumerAnswer
        ? {
            ...input.consumerAnswer,
            submittedAt: now,
          }
        : undefined,
      internalNotes: "",
      timeline: [
        {
          status: initialStatus,
          label:
            initialStatus === "payee"
              ? "Paiement confirmé"
              : "Commande enregistrée — en attente de virement bancaire",
          date: now,
          completed: true,
        },
        { status: "en_preparation", label: "En préparation à l'atelier", date: "", completed: false },
        { status: "expediee", label: "Expédiée", date: "", completed: false },
        { status: "livree", label: "Livrée", date: "", completed: false },
      ],
      createdAt: now,
    };

    store.orders.unshift(newOrder);
    appendAuditLog(store, {
      actorEmail: input.customerEmail,
      action: "order.created",
      entityType: "order",
      entityId: newOrder.reference,
      details: `Nouvelle commande (${orderItems.length} ligne(s), ${(totalCents / 100).toFixed(2)} €)`,
    });
    await writeStoreAsync(store);
    await syncOrderToSupabase(newOrder);
    await sendOrderConfirmationEmails(newOrder, store.settings.supportEmail).catch((err) =>
      console.error("[Email] Erreur confirmation commande:", err)
    );

    return NextResponse.json({ order: newOrder }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/orders]", err);
    return NextResponse.json({ error: "Erreur serveur lors de la commande." }, { status: 500 });
  }
}
