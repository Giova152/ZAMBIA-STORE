import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  appendAuditLog,
  readStoreAsync,
  syncOrderToSupabase,
  syncTicketToSupabase,
  writeStoreAsync,
} from "@/lib/store-server";
import {
  getEmailConfigStatus,
  sendAdminOrderNotificationEmail,
  sendEmailConfigurationTest,
  sendOrderStatusChangeEmails,
  sendSupportTicketEmail,
} from "@/lib/email";
import { hashStaffPassword } from "@/lib/staff-auth";
import {
  MAX_PROMO_DISCOUNT_PERCENT,
  MIN_PROMO_DISCOUNT_PERCENT,
} from "@/lib/promo-codes";
import { getRuntimeModeInfo } from "@/lib/supabase";
import { refundStripePayment } from "@/lib/payment-verification";
import { getAdminSessionFromRequest } from "@/lib/auth-session";
import {
  canPerformAdminAction,
  isStaffRole,
} from "@/lib/admin-roles";
import {
  BlogPost,
  StaffRole,
  ColorStatus,
  OrderStatus,
  Product,
  SocialQueueItem,
  StoreColor,
  TicketStatus,
} from "@/types/store";

function checkRole(req: NextRequest, allowed: readonly StaffRole[]) {
  const session = getAdminSessionFromRequest(req);
  if (!session || !isStaffRole(session.role) || !allowed.includes(session.role)) {
    return null;
  }
  return { role: session.role, email: session.email };
}

export async function GET(req: NextRequest) {
  const actor = checkRole(req, ["admin", "catalog_manager", "content_manager", "order_manager"]);
  if (!actor) {
    return NextResponse.json(
      { error: "Accès refusé. Connectez-vous avec un compte back-office autorisé." },
      { status: 403 }
    );
  }

  const store = await readStoreAsync();
  const lowStockVariants = store.variants.filter((v) => v.stock <= 3 && v.status !== "disabled");
  const revenueStatuses = new Set(["payee", "en_preparation", "expediee", "livree"]);

  // Produits enrichis de leurs variantes (avec libellé/couleur) pour l'écran de gestion des stocks.
  const colorsById = new Map(store.colors.map((c) => [c.id, c]));
  const variantsByProduct = new Map<string, Array<Record<string, unknown>>>();
  for (const v of store.variants) {
    const color = colorsById.get(v.colorId);
    const list = variantsByProduct.get(v.productId) || [];
    list.push({
      ...v,
      colorName: color?.commercialName || v.colorId,
      colorHex: color?.hexCode || "#A1A1AA",
    });
    variantsByProduct.set(v.productId, list);
  }
  const productsWithVariants = store.products.map((p) => ({
    ...p,
    variants: variantsByProduct.get(p.id) || [],
  }));

  // Rôle Gestionnaire de contenu : uniquement blog + file sociale + produits publics minimaux.
  if (actor.role === "content_manager") {
    return NextResponse.json({
      runtime: getRuntimeModeInfo(),
      role: actor.role,
      products: store.products.map((p) => ({
        id: p.id,
        slug: p.slug,
        title: p.title,
        status: p.status,
      })),
      posts: store.posts,
      socialQueue: store.socialQueue,
    });
  }

  const baseStats = {
    lowStockCount: lowStockVariants.length,
    totalProducts: store.products.length,
    publishedColors: store.colors.filter((c) => c.status === "published").length,
    pendingReviews: (store.reviews || []).filter((r) => r.status === "pending").length,
  };

  // Rôle Gestionnaire catalogue : produits, couleurs, stocks et avis, sans aucune donnée financière.
  if (actor.role === "catalog_manager") {
    return NextResponse.json({
      runtime: getRuntimeModeInfo(),
      role: actor.role,
      stats: baseStats,
      products: productsWithVariants,
      variants: store.variants,
      colors: store.colors,
      reviews: store.reviews || [],
      lowStockVariants: lowStockVariants.slice(0, 30),
    });
  }

  // Rôle Gestionnaire commandes & SAV : commandes + tickets SAV uniquement.
  if (actor.role === "order_manager") {
    return NextResponse.json({
      runtime: getRuntimeModeInfo(),
      role: actor.role,
      orders: store.orders,
      tickets: store.tickets,
    });
  }

  const primaryAdminEmail = (process.env.ADMIN_EMAIL || "admin@zambia-store.com").toLowerCase();
  const safeStaff = (store.staff || []).map((m) => ({
    id: m.id,
    fullName: m.fullName,
    email: m.email,
    role: m.role,
    active: m.active,
    createdAt: m.createdAt,
    isOwner: false,
  }));

  return NextResponse.json({
    runtime: getRuntimeModeInfo(),
    role: actor.role,
    stats: {
      totalOrders: store.orders.length,
      revenueCents: store.orders
        .filter((o) => revenueStatuses.has(o.status))
        .reduce((sum, o) => sum + o.totalCents, 0),
      openTickets: store.tickets.filter((t) => t.status !== "cloture").length,
      ...baseStats,
    },
    ...store,
    emailConfig: getEmailConfigStatus(store.settings.supportEmail),
    products: productsWithVariants,
    reviews: store.reviews || [],
    staff: [
      {
        id: "usr-owner-primary",
        fullName: "Administrateur principal ZAMBIA STORE",
        email: primaryAdminEmail,
        role: "admin",
        active: true,
        createdAt: "2026-11-01T00:00:00Z",
        isOwner: true,
      },
      ...safeStaff,
    ],
    lowStockVariants: lowStockVariants.slice(0, 30),
  });
}

const AdminActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("create_product"),
    title: z.string().min(2).max(120),
    titleEn: z.string().min(2).max(120),
    subtitle: z.string().min(2).max(180),
    description: z.string().min(10).max(1500),
    category: z.enum(["classique", "oversize", "polo", "capsule"]),
    basePriceCents: z.number().int().min(100).max(100000),
    grammageGsm: z.number().int().min(120).max(450),
    designMotif: z.enum(["minimal", "copper_crest", "lusaka_lines", "emerald_patch", "atelier_back"]),
    initialStock: z.number().int().min(0).max(999).optional(),
    frontImage: z.string().max(300).optional(),
    backImage: z.string().max(300).optional(),
  }),
  z.object({
    action: z.literal("toggle_product_status"),
    productId: z.string(),
    status: z.enum(["draft", "published", "archived"]),
  }),
  z.object({
    action: z.literal("update_product"),
    productId: z.string(),
    title: z.string().min(2).max(120),
    titleEn: z.string().min(2).max(120).optional(),
    subtitle: z.string().min(2).max(180),
    description: z.string().min(5).max(1500),
    category: z.enum(["classique", "oversize", "polo", "capsule"]),
    basePriceCents: z.number().int().min(100).max(100000),
    grammageGsm: z.number().int().min(120).max(450),
    status: z.enum(["draft", "published", "archived"]),
    featured: z.boolean().optional(),
    syncVariantsPrice: z.boolean().optional(),
    frontImage: z.string().max(300).optional(),
    backImage: z.string().max(300).optional(),
  }),
  z.object({
    action: z.literal("delete_product"),
    productId: z.string(),
  }),
  z.object({
    action: z.literal("update_variant_stock"),
    variantId: z.string(),
    stock: z.number().int().min(0).max(9999),
    priceCents: z.number().int().min(100).max(100000).optional(),
  }),
  z.object({
    action: z.literal("upsert_color"),
    id: z.string().optional(),
    commercialName: z.string().min(2).max(80),
    commercialNameEn: z.string().min(2).max(80),
    hexCode: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
    internalRef: z.string().min(2).max(40),
    status: z.enum(["draft", "validated", "published", "archived"]),
  }),
  z.object({
    action: z.literal("update_order"),
    orderId: z.string(),
    status: z.enum([
      "brouillon",
      "en_attente_paiement",
      "payee",
      "en_preparation",
      "expediee",
      "livree",
      "annulee",
      "remboursee",
    ]),
    internalNotes: z.string().max(1000).optional(),
  }),
  z.object({
    action: z.literal("update_order_status"),
    orderId: z.string(),
    status: z.enum([
      "brouillon",
      "en_attente_paiement",
      "payee",
      "en_preparation",
      "expediee",
      "livree",
      "annulee",
      "remboursee",
    ]),
    internalNotes: z.string().max(1000).optional(),
  }),
  z.object({
    action: z.literal("resend_admin_order_email"),
    orderId: z.string().min(1),
  }),
  z.object({
    action: z.literal("reply_ticket"),
    ticketId: z.string(),
    status: z.enum(["nouveau", "en_cours", "reponse_envoyee", "cloture"]),
    replyBody: z.string().max(2000).optional(),
  }),
  z.object({
    action: z.literal("update_ticket_status"),
    ticketId: z.string(),
    status: z.enum([
      "nouveau",
      "en_cours",
      "reponse_envoyee",
      "cloture",
      "open",
      "in_progress",
      "resolved",
      "closed",
    ]),
    replyBody: z.string().max(2000).optional(),
  }),
  z.object({
    action: z.literal("moderate_review"),
    reviewId: z.string(),
    status: z.enum(["pending", "published", "hidden"]),
    adminReply: z.string().max(1000).optional(),
  }),
  z.object({
    action: z.literal("delete_review"),
    reviewId: z.string(),
  }),
  z.object({
    action: z.literal("create_staff"),
    fullName: z.string().min(2, "Nom requis").max(100),
    email: z.string().email("E-mail invalide"),
    password: z.string().min(8, "8 caractères minimum").max(128),
    role: z.enum(["admin", "catalog_manager", "content_manager", "order_manager"]),
  }),
  z.object({
    action: z.literal("toggle_staff"),
    staffId: z.string(),
    active: z.boolean(),
  }),
  z.object({
    action: z.literal("delete_staff"),
    staffId: z.string(),
  }),
  z.object({
    action: z.literal("create_post"),
    titleFr: z.string().min(4).max(160),
    excerptFr: z.string().min(10).max(320),
    contentFr: z.string().min(20).max(4000),
    titleEn: z.string().min(4).max(160),
    excerptEn: z.string().min(10).max(320),
    contentEn: z.string().min(20).max(4000),
    category: z.enum(["classique", "oversize", "entretien", "atelier"]),
    published: z.boolean(),
    coverImage: z.string().max(400).optional(),
  }),
  z.object({
    action: z.literal("update_post"),
    postId: z.string(),
    published: z.boolean().optional(),
    titleFr: z.string().min(2).max(160).optional(),
    excerptFr: z.string().min(2).max(320).optional(),
    coverImage: z.string().max(400).optional(),
  }),
  z.object({
    action: z.literal("delete_post"),
    postId: z.string(),
  }),
  z.object({
    action: z.literal("queue_social"),
    platform: z.enum(["instagram", "facebook_group", "tiktok", "x"]),
    productSlug: z.string().min(2),
    caption: z.string().min(5).max(500),
  }),
  z.object({
    action: z.literal("send_test_email"),
  }),
  z.object({
    action: z.literal("update_settings"),
    storeName: z.string().min(2).max(60),
    announcementFr: z.string().min(2).max(200),
    announcementEn: z.string().min(2).max(200),
    heroBadgeFr: z.string().min(2).max(80),
    heroTitleFr: z.string().min(4).max(120),
    heroSubtitleFr: z.string().min(10).max(320),
    freeShippingThresholdCents: z.number().int().min(0).max(100000),
    standardShippingCents: z.number().int().min(0).max(10000),
    flocageFeeCents: z.number().int().min(0).max(10000),
    badgeFeeCents: z.number().int().min(0).max(10000),
    musicEnabled: z.boolean(),
    retargetingEnabled: z.boolean(),
    retargetingPromoCode: z.string().max(30),
    supportEmail: z.string().email(),
    bankIban: z.string().min(8).max(60),
    bankBic: z.string().min(4).max(24),
    socialInstagram: z.string().max(240).optional(),
    socialFacebook: z.string().max(240).optional(),
    socialTiktok: z.string().max(240).optional(),
    socialWhatsapp: z.string().max(240).optional(),
    socialX: z.string().max(240).optional(),
    categoryImages: z
      .object({
        classique: z.string().max(400).optional(),
        oversize: z.string().max(400).optional(),
        polo: z.string().max(400).optional(),
        capsule: z.string().max(400).optional(),
      })
      .optional(),
    promoCodes: z
      .array(
        z.object({
          code: z.string().min(2).max(30),
          discountPercent: z
            .number()
            .int()
            .min(MIN_PROMO_DISCOUNT_PERCENT)
            .max(MAX_PROMO_DISCOUNT_PERCENT),
          active: z.boolean(),
        })
      )
      .max(20),
  }),
]);

export async function POST(req: NextRequest) {
  const actor = checkRole(req, ["admin", "catalog_manager", "content_manager", "order_manager"]);
  if (!actor) {
    return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
  }

  try {
    const body = await req.json();
    const parsed = AdminActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Action invalide.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const input = parsed.data;
    if (!canPerformAdminAction(actor.role, input.action)) {
      const roleLabel =
        actor.role === "content_manager"
          ? "Gestionnaire de contenu"
          : actor.role === "catalog_manager"
            ? "Gestionnaire catalogue"
            : actor.role === "order_manager"
              ? "Gestionnaire commandes & SAV"
              : "votre rôle";
      return NextResponse.json(
        { error: `Votre rôle ${roleLabel} ne permet pas cette action.` },
        { status: 403 }
      );
    }

    const store = await readStoreAsync();
    const now = new Date().toISOString();

    switch (input.action) {
      case "create_product": {
        const slug =
          input.title
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/(^-|-$)/g, "") +
          "-" +
          Math.floor(100 + Math.random() * 900);

        const newProd: Product = {
          id: `prod-${Date.now()}`,
          slug,
          title: input.title,
          titleEn: input.titleEn,
          subtitle: input.subtitle,
          subtitleEn: input.subtitle,
          description: input.description,
          descriptionEn: input.description,
          category: input.category,
          status: "published",
          basePriceCents: input.basePriceCents,
          grammageGsm: input.grammageGsm,
          featured: false,
          isNew: true,
          validatedDesign: true,
          designMotif: input.designMotif,
          careInstructions: "Lavage 30°C sur l'envers. Séchage naturel.",
          careInstructionsEn: "Wash 30°C inside out. Air dry.",
          materialsAvailable: ["Coton bio peigné"],
          stylesAvailable: [input.category === "polo" ? "polo" : input.category === "oversize" ? "oversize" : "col_rond"],
          frontImage: input.frontImage || undefined,
          backImage: input.backImage || undefined,
          createdAt: now,
        };
        // Create default variants for published colors (S, M, L, XL)
        const pubColors = store.colors.filter((c) => c.status === "published").slice(0, 3);
        const variantColors = pubColors.length > 0 ? pubColors : store.colors.slice(0, 1);
        if (variantColors.length === 0) {
          return NextResponse.json(
            { error: "Créez d'abord au moins un coloris dans l'onglet Couleurs avant d'ajouter un produit." },
            { status: 400 }
          );
        }
        store.products.unshift(newProd);
        const initialStock = input.initialStock ?? 12;
        const defaultSizes: Array<"S" | "M" | "L" | "XL"> = ["S", "M", "L", "XL"];
        for (const col of variantColors) {
          for (const size of defaultSizes) {
            store.variants.push({
              id: `var-${newProd.id}-${col.id}-${size}`,
              productId: newProd.id,
              sku: `ZMB-NEW-${col.internalRef.slice(-3)}-${size}-${Math.floor(10 + Math.random() * 89)}`,
              size,
              colorId: col.id,
              material: "Coton bio peigné",
              style: newProd.stylesAvailable[0],
              priceCents: input.basePriceCents,
              stock: initialStock,
              status: initialStock > 0 ? "active" : "out_of_stock",
            });
          }
        }

        appendAuditLog(store, {
          actorEmail: actor.email,
          action: "product.created",
          entityType: "product",
          entityId: newProd.id,
          details: `Création du produit "${newProd.title}" (${input.grammageGsm} g/m²)`,
        });
        await writeStoreAsync(store);
        return NextResponse.json({ product: newProd });
      }

      case "toggle_product_status": {
        const prod = store.products.find((p) => p.id === input.productId);
        if (!prod) return NextResponse.json({ error: "Produit introuvable" }, { status: 404 });
        prod.status = input.status;
        appendAuditLog(store, {
          actorEmail: actor.email,
          action: "product.status_updated",
          entityType: "product",
          entityId: prod.id,
          details: `Statut du produit "${prod.title}" -> ${input.status}`,
        });
        await writeStoreAsync(store);
        return NextResponse.json({ product: prod });
      }

      case "update_product": {
        const prod = store.products.find((p) => p.id === input.productId);
        if (!prod) return NextResponse.json({ error: "Produit introuvable" }, { status: 404 });
        prod.title = input.title;
        if (input.titleEn) prod.titleEn = input.titleEn;
        prod.subtitle = input.subtitle;
        prod.description = input.description;
        prod.category = input.category;
        prod.basePriceCents = input.basePriceCents;
        prod.grammageGsm = input.grammageGsm;
        prod.status = input.status;
        if (typeof input.featured === "boolean") prod.featured = input.featured;
        if (typeof input.frontImage === "string") {
          prod.frontImage = input.frontImage.trim() || undefined;
        }
        if (typeof input.backImage === "string") {
          prod.backImage = input.backImage.trim() || undefined;
        }

        if (input.syncVariantsPrice) {
          const productVariants = store.variants.filter((v) => v.productId === prod.id);
          if (productVariants.length > 0) {
            const currentMinVariant = Math.min(...productVariants.map((v) => v.priceCents));
            const effectiveDelta = input.basePriceCents - currentMinVariant;
            if (effectiveDelta !== 0) {
              for (const v of productVariants) {
                v.priceCents = Math.max(100, v.priceCents + effectiveDelta);
              }
            }
          }
        }

        appendAuditLog(store, {
          actorEmail: actor.email,
          action: "product.updated",
          entityType: "product",
          entityId: prod.id,
          details: `Modification de "${prod.title}" (${(prod.basePriceCents / 100).toFixed(2)} €, ${prod.grammageGsm} g/m², ${prod.status})`,
        });
        await writeStoreAsync(store);
        return NextResponse.json({ product: prod });
      }

      case "delete_product": {
        const idx = store.products.findIndex((p) => p.id === input.productId);
        if (idx === -1) return NextResponse.json({ error: "Produit introuvable" }, { status: 404 });
        const [removed] = store.products.splice(idx, 1);
        store.variants = store.variants.filter((v) => v.productId !== removed.id);
        appendAuditLog(store, {
          actorEmail: actor.email,
          action: "product.deleted",
          entityType: "product",
          entityId: removed.id,
          details: `Suppression du produit "${removed.title}" et de ses variantes`,
        });
        await writeStoreAsync(store);
        return NextResponse.json({ deleted: true });
      }

      case "update_variant_stock": {
        const variant = store.variants.find((v) => v.id === input.variantId);
        if (!variant) return NextResponse.json({ error: "Variante introuvable" }, { status: 404 });
        variant.stock = input.stock;
        variant.status = input.stock === 0 ? "out_of_stock" : "active";
        if (typeof input.priceCents === "number") {
          variant.priceCents = input.priceCents;
        }
        appendAuditLog(store, {
          actorEmail: actor.email,
          action: "variant.updated",
          entityType: "variant",
          entityId: variant.sku,
          details: `Stock mis à jour : ${variant.stock} unités (${(variant.priceCents / 100).toFixed(2)} €)`,
        });
        await writeStoreAsync(store);
        return NextResponse.json({ variant });
      }

      case "upsert_color": {
        const cleanName = input.commercialName.trim();
        const cleanNameEn = input.commercialNameEn.trim() || cleanName;
        const cleanRef = input.internalRef.trim().toUpperCase();
        let color: StoreColor | undefined;
        if (input.id) {
          color = store.colors.find((c) => c.id === input.id);
          if (!color) {
            return NextResponse.json({ error: "Coloris introuvable." }, { status: 404 });
          }
        }
        const duplicateRef = store.colors.find(
          (c) => c.id !== color?.id && c.internalRef.trim().toUpperCase() === cleanRef
        );
        if (duplicateRef) {
          return NextResponse.json(
            {
              error: `La référence « ${cleanRef} » est déjà utilisée par le coloris « ${duplicateRef.commercialName} ».`,
            },
            { status: 400 }
          );
        }
        if (color) {
          color.commercialName = cleanName;
          color.commercialNameEn = cleanNameEn;
          color.hexCode = input.hexCode.toUpperCase();
          color.internalRef = cleanRef;
          color.status = input.status as ColorStatus;
          color.updatedAt = now;
        } else {
          color = {
            id: `col-${Date.now()}`,
            commercialName: cleanName,
            commercialNameEn: cleanNameEn,
            hexCode: input.hexCode.toUpperCase(),
            internalRef: cleanRef,
            status: input.status as ColorStatus,
            author: actor.email,
            updatedAt: now,
          };
          store.colors.push(color);
        }
        appendAuditLog(store, {
          actorEmail: actor.email,
          action: `color.${input.status}`,
          entityType: "color",
          entityId: color.internalRef,
          details: `Couleur "${color.commercialName}" (${color.hexCode}) -> ${color.status}`,
        });
        await writeStoreAsync(store);
        return NextResponse.json({ color });
      }

      case "update_order_status":
      case "update_order": {
        const order = store.orders.find((o) => o.id === input.orderId);
        if (!order) return NextResponse.json({ error: "Commande introuvable" }, { status: 404 });
        const prev = order.status;
        const nextStatus = input.status as OrderStatus;

        if (nextStatus === "remboursee" && actor.role !== "admin") {
          return NextResponse.json(
            { error: "Seul un administrateur peut déclencher un remboursement." },
            { status: 403 }
          );
        }

        let refundId: string | undefined;
        let refundedViaStripe = false;
        if (
          nextStatus === "remboursee" &&
          prev !== "remboursee" &&
          order.paymentMethod === "stripe" &&
          order.paymentRef?.startsWith("pi_")
        ) {
          const refundRes = await refundStripePayment(order.paymentRef);
          if (!refundRes.ok) {
            return NextResponse.json({ error: refundRes.error }, { status: 502 });
          }
          refundId = refundRes.refundId;
          refundedViaStripe = true;
          const noteLine = `[${now}] Remboursement Stripe émis (${refundRes.refundId})`;
          order.internalNotes = order.internalNotes
            ? `${order.internalNotes}\n${noteLine}`
            : noteLine;
        }

        order.status = nextStatus;
        if (typeof input.internalNotes === "string") {
          order.internalNotes = input.internalNotes;
        }
        // Update timeline progress
        const stepOrder: OrderStatus[] = ["payee", "en_preparation", "expediee", "livree"];
        const targetIdx = stepOrder.indexOf(order.status);
        if (targetIdx >= 0) {
          order.timeline = order.timeline.map((step) => {
            const idx = stepOrder.indexOf(step.status);
            if (idx >= 0 && idx <= targetIdx) {
              return { ...step, completed: true, date: step.date || now };
            }
            return step;
          });
        }
        appendAuditLog(store, {
          actorEmail: actor.email,
          action: "order.status_updated",
          entityType: "order",
          entityId: order.reference,
          details: refundId
            ? `Statut modifié : ${prev} -> ${order.status} (remboursement Stripe ${refundId})`
            : `Statut modifié : ${prev} -> ${order.status}`,
        });
        await writeStoreAsync(store);
        await syncOrderToSupabase(order);
        let emailSent = false;
        let adminEmailSent = false;
        let emailError: string | undefined;
        if (prev !== order.status) {
          const report = await sendOrderStatusChangeEmails(order, [
            store.settings.supportEmail,
          ]).catch((err) => {
            console.error("[Email] Erreur mise à jour commande:", err);
            emailError = "Erreur interne lors de l'envoi de l'e-mail.";
            return null;
          });
          emailSent = Boolean(report?.customer.ok);
          adminEmailSent = Boolean(report?.admin.ok);
          emailError = report?.customer.error || emailError;
        }
        return NextResponse.json({
          order,
          emailSent,
          adminEmailSent,
          emailError,
          refundedViaStripe,
          refundId,
        });
      }

      case "update_ticket_status":
      case "reply_ticket": {
        const ticket = store.tickets.find((t) => t.id === input.ticketId);
        if (!ticket) return NextResponse.json({ error: "Ticket introuvable" }, { status: 404 });
        const statusMap: Record<string, TicketStatus> = {
          open: "nouveau",
          in_progress: "en_cours",
          resolved: "reponse_envoyee",
          closed: "cloture",
          nouveau: "nouveau",
          en_cours: "en_cours",
          reponse_envoyee: "reponse_envoyee",
          cloture: "cloture",
        };
        ticket.status = statusMap[input.status] || "en_cours";
        ticket.updatedAt = now;
        if (input.replyBody?.trim()) {
          ticket.messages.push({
            id: `msg-${Date.now()}`,
            senderRole: "admin",
            senderName: `Équipe SAV (${actor.email})`,
            body: input.replyBody.trim(),
            createdAt: now,
          });
        }
        appendAuditLog(store, {
          actorEmail: actor.email,
          action: "ticket.updated",
          entityType: "ticket",
          entityId: ticket.ticketNumber,
          details: `Statut -> ${ticket.status}${input.replyBody?.trim() ? " + réponse envoyée" : ""}`,
        });
        await writeStoreAsync(store);
        await syncTicketToSupabase(ticket);
        let emailSent = false;
        if (input.replyBody?.trim()) {
          emailSent = await sendSupportTicketEmail(ticket, "replied", input.replyBody.trim()).catch((err) => {
            console.error("[Email] Erreur réponse SAV:", err);
            return false;
          });
        }
        return NextResponse.json({ ticket, emailSent });
      }

      case "moderate_review": {
        if (!Array.isArray(store.reviews)) store.reviews = [];
        const review = store.reviews.find((r) => r.id === input.reviewId);
        if (!review) return NextResponse.json({ error: "Avis introuvable" }, { status: 404 });
        review.status = input.status;
        if (typeof input.adminReply === "string") {
          review.adminReply = input.adminReply.trim() || undefined;
        }
        appendAuditLog(store, {
          actorEmail: actor.email,
          action: "review.moderated",
          entityType: "product",
          entityId: review.productId,
          details: `Avis ${review.id} (${review.authorName}) -> ${review.status}`,
        });
        await writeStoreAsync(store);
        return NextResponse.json({ review });
      }

      case "delete_review": {
        if (!Array.isArray(store.reviews)) store.reviews = [];
        const idx = store.reviews.findIndex((r) => r.id === input.reviewId);
        if (idx === -1) return NextResponse.json({ error: "Avis introuvable" }, { status: 404 });
        const [removed] = store.reviews.splice(idx, 1);
        appendAuditLog(store, {
          actorEmail: actor.email,
          action: "review.deleted",
          entityType: "product",
          entityId: removed.productId,
          details: `Suppression avis ${removed.id} (${removed.authorName})`,
        });
        await writeStoreAsync(store);
        return NextResponse.json({ deleted: true });
      }

      case "create_staff": {
        if (!Array.isArray(store.staff)) store.staff = [];
        const cleanEmail = input.email.trim().toLowerCase();
        const ownerEmail = (process.env.ADMIN_EMAIL || "admin@zambia-store.com").toLowerCase();
        if (
          cleanEmail === ownerEmail ||
          store.staff.some((m) => m.email.toLowerCase() === cleanEmail)
        ) {
          return NextResponse.json(
            { error: "Cet e-mail possède déjà un accès back-office." },
            { status: 409 }
          );
        }

        const newMember = {
          id: `stf-${Date.now()}`,
          fullName: input.fullName.trim(),
          email: cleanEmail,
          role: input.role,
          passwordHash: hashStaffPassword(input.password),
          active: true,
          createdAt: now,
        };
        store.staff.push(newMember);
        appendAuditLog(store, {
          actorEmail: actor.email,
          action: "staff.created",
          entityType: "settings",
          entityId: newMember.id,
          details: `Ajout du collaborateur "${newMember.fullName}" (${newMember.email}, rôle ${newMember.role})`,
        });
        await writeStoreAsync(store);
        return NextResponse.json({
          staffMember: {
            id: newMember.id,
            fullName: newMember.fullName,
            email: newMember.email,
            role: newMember.role,
            active: newMember.active,
            createdAt: newMember.createdAt,
            isOwner: false,
          },
        });
      }

      case "toggle_staff": {
        if (!Array.isArray(store.staff)) store.staff = [];
        const member = store.staff.find((m) => m.id === input.staffId);
        if (!member) {
          return NextResponse.json({ error: "Collaborateur introuvable." }, { status: 404 });
        }
        member.active = input.active;
        appendAuditLog(store, {
          actorEmail: actor.email,
          action: input.active ? "staff.activated" : "staff.suspended",
          entityType: "settings",
          entityId: member.id,
          details: `Accès ${input.active ? "réactivé" : "suspendu"} pour ${member.email}`,
        });
        await writeStoreAsync(store);
        return NextResponse.json({ updated: true });
      }

      case "delete_staff": {
        if (!Array.isArray(store.staff)) store.staff = [];
        const idx = store.staff.findIndex((m) => m.id === input.staffId);
        if (idx === -1) {
          return NextResponse.json({ error: "Collaborateur introuvable." }, { status: 404 });
        }
        const [removed] = store.staff.splice(idx, 1);
        appendAuditLog(store, {
          actorEmail: actor.email,
          action: "staff.deleted",
          entityType: "settings",
          entityId: removed.id,
          details: `Suppression de l'accès back-office de ${removed.email}`,
        });
        await writeStoreAsync(store);
        return NextResponse.json({ deleted: true });
      }

      case "create_post": {
        const slug =
          input.titleFr
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/(^-|-$)/g, "") +
          "-" +
          Math.floor(10 + Math.random() * 89);

        const post: BlogPost = {
          id: `post-${Date.now()}`,
          slug,
          category: input.category,
          published: input.published,
          coverAccent: "#C86D3B",
          coverImage: input.coverImage?.trim() || undefined,
          readingTimeMin: Math.max(2, Math.round(input.contentFr.length / 450)),
          createdAt: now,
          fr: {
            title: input.titleFr,
            excerpt: input.excerptFr,
            content: input.contentFr.split("\n").filter((p) => p.trim().length > 0),
          },
          en: {
            title: input.titleEn,
            excerpt: input.excerptEn,
            content: input.contentEn.split("\n").filter((p) => p.trim().length > 0),
          },
        };
        store.posts.unshift(post);
        appendAuditLog(store, {
          actorEmail: actor.email,
          action: "post.created",
          entityType: "post",
          entityId: post.slug,
          details: `Article blog créé (${post.published ? "publié" : "brouillon"})`,
        });
        await writeStoreAsync(store);
        return NextResponse.json({ post });
      }

      case "update_post": {
        const post = store.posts.find((p) => p.id === input.postId);
        if (!post) return NextResponse.json({ error: "Article introuvable" }, { status: 404 });
        if (typeof input.published === "boolean") post.published = input.published;
        if (input.titleFr) post.fr.title = input.titleFr.trim();
        if (input.excerptFr) post.fr.excerpt = input.excerptFr.trim();
        if (typeof input.coverImage === "string") {
          post.coverImage = input.coverImage.trim() || undefined;
        }
        appendAuditLog(store, {
          actorEmail: actor.email,
          action: "post.updated",
          entityType: "post",
          entityId: post.slug,
          details: `Article "${post.fr.title}" (${post.published ? "publié" : "brouillon"})`,
        });
        await writeStoreAsync(store);
        return NextResponse.json({ post });
      }

      case "delete_post": {
        const idx = store.posts.findIndex((p) => p.id === input.postId);
        if (idx === -1) return NextResponse.json({ error: "Article introuvable" }, { status: 404 });
        const [removed] = store.posts.splice(idx, 1);
        appendAuditLog(store, {
          actorEmail: actor.email,
          action: "post.deleted",
          entityType: "post",
          entityId: removed.slug,
          details: `Suppression de l'article "${removed.fr.title}"`,
        });
        await writeStoreAsync(store);
        return NextResponse.json({ deleted: true });
      }

      case "queue_social": {
        const isGroup = input.platform === "facebook_group";
        const item: SocialQueueItem = {
          id: `soc-${Date.now()}`,
          platform: input.platform,
          productSlug: input.productSlug,
          caption: input.caption,
          status: isGroup ? "manual_fallback" : "simulated_sent",
          note: isGroup
            ? "Restriction API groupes : partage manuel / copier le lien activé en repli."
            : "Publication enregistrée en file d'attente. Connectez votre webhook social pour diffusion automatique.",
          createdAt: now,
        };
        store.socialQueue.unshift(item);
        appendAuditLog(store, {
          actorEmail: actor.email,
          action: "social.queued",
          entityType: "social",
          entityId: item.id,
          details: `Publication ${item.platform} (${item.status}) pour ${item.productSlug}`,
        });
        await writeStoreAsync(store);
        return NextResponse.json({ socialItem: item });
      }

      case "resend_admin_order_email": {
        const order = store.orders.find((o) => o.id === input.orderId);
        if (!order) {
          return NextResponse.json({ error: "Commande introuvable." }, { status: 404 });
        }
        const report = await sendAdminOrderNotificationEmail(order, "new", [
          store.settings.supportEmail,
        ]);
        appendAuditLog(store, {
          actorEmail: actor.email,
          action: "order.admin_email_resent",
          entityType: "order",
          entityId: order.reference,
          details: report.ok
            ? `Alerte commande renvoyée à ${report.recipients.join(", ")}`
            : `Échec renvoi alerte : ${report.errors.join(" | ")}`,
        });
        await writeStoreAsync(store);
        return NextResponse.json({
          ok: report.ok,
          recipients: report.recipients,
          errors: report.errors,
        });
      }

      case "send_test_email": {
        const report = await sendEmailConfigurationTest([
          store.settings.supportEmail,
        ]);
        appendAuditLog(store, {
          actorEmail: actor.email,
          action: "email.test_sent",
          entityType: "settings",
          entityId: "email-config",
          details: report.ok
            ? `E-mail de test envoyé à ${report.recipients.join(", ")}`
            : `Échec e-mail de test : ${report.errors.join(" | ")}`,
        });
        await writeStoreAsync(store);
        return NextResponse.json({
          ok: report.ok,
          recipients: report.recipients,
          errors: report.errors,
          emailConfig: getEmailConfigStatus(store.settings.supportEmail),
        });
      }

      case "update_settings": {
        store.settings = {
          storeName: input.storeName.trim(),
          announcementFr: input.announcementFr.trim(),
          announcementEn: input.announcementEn.trim(),
          heroBadgeFr: input.heroBadgeFr.trim(),
          heroTitleFr: input.heroTitleFr.trim(),
          heroSubtitleFr: input.heroSubtitleFr.trim(),
          freeShippingThresholdCents: input.freeShippingThresholdCents,
          standardShippingCents: input.standardShippingCents,
          flocageFeeCents: input.flocageFeeCents,
          badgeFeeCents: input.badgeFeeCents,
          musicEnabled: input.musicEnabled,
          retargetingEnabled: input.retargetingEnabled,
          retargetingPromoCode: input.retargetingPromoCode.trim().toUpperCase(),
          supportEmail: input.supportEmail.trim(),
          bankIban: input.bankIban.trim(),
          bankBic: input.bankBic.trim(),
          socialInstagram: input.socialInstagram?.trim() || "",
          socialFacebook: input.socialFacebook?.trim() || "",
          socialTiktok: input.socialTiktok?.trim() || "",
          socialWhatsapp: input.socialWhatsapp?.trim() || "",
          socialX: input.socialX?.trim() || "",
          categoryImages: {
            classique:
              input.categoryImages?.classique !== undefined
                ? input.categoryImages.classique.trim() || "/images/tee-lusaka-black.jpg"
                : store.settings.categoryImages?.classique || "/images/tee-lusaka-black.jpg",
            oversize:
              input.categoryImages?.oversize !== undefined
                ? input.categoryImages.oversize.trim() || "/images/tee-kafue-emerald.jpg"
                : store.settings.categoryImages?.oversize || "/images/tee-kafue-emerald.jpg",
            polo:
              input.categoryImages?.polo !== undefined
                ? input.categoryImages.polo.trim() || "/images/polo-atelier-navy.jpg"
                : store.settings.categoryImages?.polo || "/images/polo-atelier-navy.jpg",
            capsule:
              input.categoryImages?.capsule !== undefined
                ? input.categoryImages.capsule.trim() || "/images/tee-copper-classic.jpg"
                : store.settings.categoryImages?.capsule || "/images/tee-copper-classic.jpg",
          },
          promoCodes: input.promoCodes.map((p) => ({
            code: p.code.trim().toUpperCase(),
            discountPercent: p.discountPercent,
            active: p.active,
          })),
        };
        appendAuditLog(store, {
          actorEmail: actor.email,
          action: "settings.updated",
          entityType: "settings",
          entityId: "store-settings",
          details: `Mise à jour des paramètres boutique (livraison offerte ≥ ${(
            store.settings.freeShippingThresholdCents / 100
          ).toFixed(0)} €, ${store.settings.promoCodes.length} code(s) promo)`,
        });
        await writeStoreAsync(store);
        return NextResponse.json({ settings: store.settings });
      }
    }
  } catch (err) {
    console.error("[POST /api/admin]", err);
    return NextResponse.json({ error: "Erreur serveur back-office." }, { status: 500 });
  }
}
