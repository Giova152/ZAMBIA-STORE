import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { appendAuditLog, readStoreAsync, writeStoreAsync } from "@/lib/store-server";
import { ProductReview } from "@/types/store";
import { checkRateLimit, getClientIpFromHeaders } from "@/lib/security";

const CreateReviewSchema = z.object({
  productId: z.string().min(1),
  authorName: z.string().min(2, "Nom requis").max(80),
  authorEmail: z.string().email("E-mail invalide"),
  rating: z.number().int().min(1).max(5),
  title: z.string().min(3, "Titre requis").max(120),
  comment: z.string().min(10, "Commentaire trop court (10 caractères min.)").max(1200),
});

function toPublicReview(review: ProductReview) {
  const { authorEmail: _authorEmail, ...publicReview } = review;
  return publicReview;
}

export async function GET(req: NextRequest) {
  const productId = req.nextUrl.searchParams.get("productId")?.trim();
  const store = await readStoreAsync();
  const allReviews = store.reviews || [];

  const published = allReviews.filter(
    (r) => r.status === "published" && (!productId || r.productId === productId)
  );

  const count = published.length;
  const average =
    count > 0
      ? Number((published.reduce((sum, r) => sum + r.rating, 0) / count).toFixed(1))
      : 0;

  return NextResponse.json({
    reviews: published.map(toPublicReview),
    count,
    average,
  });
}

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIpFromHeaders(req.headers);
    if (!checkRateLimit(`review-create:${ip}`, { max: 6, windowMs: 10 * 60 * 1000 }).allowed) {
      return NextResponse.json(
        { error: "Trop d'avis envoyés. Veuillez réessayer dans quelques minutes." },
        { status: 429 }
      );
    }
    const body = await req.json();
    const parsed = CreateReviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Veuillez vérifier les champs de votre avis.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const store = await readStoreAsync();
    const product = store.products.find((p) => p.id === input.productId);
    if (!product) {
      return NextResponse.json({ error: "Produit introuvable." }, { status: 404 });
    }

    const cleanEmail = input.authorEmail.trim().toLowerCase();
    const verifiedPurchase = store.orders.some(
      (o) =>
        o.customerEmail.toLowerCase() === cleanEmail &&
        !["annulee", "remboursee"].includes(o.status) &&
        o.items.some((i) => i.productId === input.productId)
    );

    const review: ProductReview = {
      id: `rev-${Date.now()}`,
      productId: input.productId,
      authorName: input.authorName.trim(),
      authorEmail: cleanEmail,
      rating: input.rating as 1 | 2 | 3 | 4 | 5,
      title: input.title.trim(),
      comment: input.comment.trim(),
      verifiedPurchase,
      status: verifiedPurchase ? "published" : "pending",
      createdAt: new Date().toISOString(),
    };

    if (!Array.isArray(store.reviews)) store.reviews = [];
    store.reviews.unshift(review);

    appendAuditLog(store, {
      actorEmail: cleanEmail,
      action: "review.submitted",
      entityType: "product",
      entityId: product.id,
      details: `Avis ${review.rating}/5 sur "${product.title}" (${
        verifiedPurchase ? "achat vérifié — publié" : "en attente de modération"
      })`,
    });

    await writeStoreAsync(store);

    return NextResponse.json(
      {
        review,
        publishedImmediately: review.status === "published",
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("[POST /api/reviews]", err);
    return NextResponse.json(
      { error: "Erreur serveur lors de l'enregistrement de votre avis." },
      { status: 500 }
    );
  }
}
