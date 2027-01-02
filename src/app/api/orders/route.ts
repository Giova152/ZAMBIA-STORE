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
import {
  verifyFeexPayPayment,
  verifyStripePayment,
} from "@/lib/payment-verification";
import { calculateDiscountCents, calculateShippingCents, formatPrice } from "@/lib/format";
import {
  calculatePromoDiscountCents,
  findActivePromoCode,
  normalizePromoCode,
} from "@/lib/promo-codes";
import { Order, OrderItem } from "@/types/store";
import { checkRateLimit, getClientIpFromHeaders } from "@/lib/security";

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

/** Retire les champs internes avant de renvoyer une commande au client. */
function toPublicOrder(order: Order): Omit<Order, "internalNotes"> {
  const { internalNotes: _internalNotes, ...publicOrder } = order;
  return publicOrder;
}

export async function GET(req: NextRequest) {
  const ip = getClientIpFromHeaders(req.headers);
  if (!checkRateLimit(`order-lookup:${ip}`, { max: 30, windowMs: 10 * 60 * 1000 }).allowed) {
    return NextResponse.json(
      { error: "Trop de recherches de suivi. Réessayez dans quelques minutes." },
      { status: 429 }
    );
  }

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
    return NextResponse.json({ order: toPublicOrder(order) });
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
    return NextResponse.json({ order: toPublicOrder(order) });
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
      return NextResponse.json({ orders: orders.map(toPublicOrder) });
    }

    // Mode démo local (sans Supabase Auth)
    const orders = store.orders.filter(
      (o) =>
        (userId && o.userId === userId) ||
        (email && o.customerEmail.toLowerCase() === email)
    );
    return NextResponse.json({ orders: orders.map(toPublicOrder) });
  }

  return NextResponse.json(
    { error: "Paramètres requis : reference + email, token, ou userId." },
    { status: 400 }
  );
}

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIpFromHeaders(req.headers);
    if (!checkRateLimit(`order-create:${ip}`, { max: 15, windowMs: 10 * 60 * 1000 }).allowed) {
      return NextResponse.json(
        { error: "Trop de tentatives de commande. Veuillez réessayer dans quelques minutes." },
        { status: 429 }
      );
    }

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

    // Validate stock & recalculate prices server-side (aucune mutation avant paiement vérifié)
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

    const subtotalCents = orderItems.reduce(
      (sum, i) => sum + i.unitPriceCents * i.quantity,
      0
    );
    const codeUpper = normalizePromoCode(input.promoCode);
    const matchedPromo = findActivePromoCode(store.settings.promoCodes, codeUpper);
    const discountCents = matchedPromo
      ? calculatePromoDiscountCents(subtotalCents, matchedPromo.discountPercent)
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
    let paymentRef = "";
    let initialStatus: Order["status"] = "en_attente_paiement";
    let initialStatusLabel = "Commande enregistrée — en attente de virement bancaire";

    if (input.paymentMethod === "stripe") {
      const paymentIntentId = (
        input.stripePaymentIntentId ||
        input.paymentIntentId ||
        ""
      ).trim();
      if (!paymentIntentId) {
        return NextResponse.json(
          { error: "Référence de paiement carte manquante." },
          { status: 400 }
        );
      }
      if (store.orders.some((o) => o.paymentRef === paymentIntentId)) {
        return NextResponse.json(
          { error: "Ce paiement a déjà été utilisé pour une commande." },
          { status: 409 }
        );
      }
      const verification = await verifyStripePayment(paymentIntentId, totalCents);
      if (!verification.ok) {
        return NextResponse.json(
          { error: verification.error },
          {
            status:
              verification.status === "unconfigured"
                ? 503
                : verification.status === "pending"
                  ? 409
                  : 402,
          }
        );
      }
      paymentRef = verification.paymentRef;
      initialStatus = "payee";
      initialStatusLabel = "Paiement carte bancaire (Stripe) confirmé";
    } else if (input.paymentMethod === "feexpay_momo") {
      const reference = (input.feexpayReference || "").trim();
      if (!reference) {
        return NextResponse.json(
          { error: "Référence de paiement Mobile Money manquante." },
          { status: 400 }
        );
      }
      if (store.orders.some((o) => o.paymentRef === reference)) {
        return NextResponse.json(
          { error: "Ce paiement Mobile Money a déjà été utilisé pour une commande." },
          { status: 409 }
        );
      }
      const verification = await verifyFeexPayPayment(reference, totalCents);
      if (!verification.ok) {
        return NextResponse.json(
          { error: verification.error },
          {
            status:
              verification.status === "unconfigured"
                ? 503
                : verification.status === "pending"
                  ? 409
                  : 402,
          }
        );
      }
      paymentRef = verification.paymentRef;
      initialStatus = "payee";
      initialStatusLabel = "Paiement Mobile Money (FeexPay) confirmé";
    } else if (input.paymentMethod === "bank_transfer_demo") {
      paymentRef = `ZMB-PAY-${Math.floor(100000 + Math.random() * 900000)}`;
      initialStatus = "en_attente_paiement";
      initialStatusLabel = "Commande enregistrée — en attente de virement bancaire";
    } else {
      const demoAllowed =
        process.env.NODE_ENV !== "production" ||
        process.env.ALLOW_DEMO_PAYMENTS === "true";
      if (!demoAllowed) {
        return NextResponse.json(
          { error: "Ce moyen de paiement de démonstration n'est pas activé en production." },
          { status: 400 }
        );
      }
      paymentRef = `ZMB-PAY-${Math.floor(100000 + Math.random() * 900000)}`;
      initialStatus = "payee";
      initialStatusLabel = "Paiement confirmé (mode démonstration)";
    }

    // Decrement variant stock now that payment is validated
    for (const item of input.items) {
      const variant = store.variants.find((v) => v.id === item.variantId)!;
      variant.stock = Math.max(0, variant.stock - item.quantity);
      if (variant.stock === 0) {
        variant.status = "out_of_stock";
      }
    }

    const reference = generateOrderReference(store.orders.length);
    const trackingToken = `trk-${Date.now().toString(36)}-${Math.random()
      .toString(36)
      .slice(2, 8)}`;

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
      paymentRef,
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
          label: initialStatusLabel,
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
      details: `Nouvelle commande (${orderItems.length} ligne(s), ${formatPrice(totalCents, "fr")})`,
    });
    await writeStoreAsync(store);
    await syncOrderToSupabase(newOrder);
    const emailReport = await sendOrderConfirmationEmails(newOrder, [
      store.settings.supportEmail,
    ]).catch((err) => {
      console.error("[Email] Erreur confirmation commande:", err);
      return null;
    });
    if (emailReport && (!emailReport.customer.ok || !emailReport.admin.ok)) {
      console.error(
        "[Email] Notifications incomplètes pour",
        newOrder.reference,
        {
          customer: emailReport.customer.error || "ok",
          admin: emailReport.admin.errors,
        }
      );
    }

    return NextResponse.json(
      {
        order: newOrder,
        notifications: {
          customerEmailSent: Boolean(emailReport?.customer.ok),
          adminEmailSent: Boolean(emailReport?.admin.ok),
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("[POST /api/orders]", err);
    return NextResponse.json({ error: "Erreur serveur lors de la commande." }, { status: 500 });
  }
}
