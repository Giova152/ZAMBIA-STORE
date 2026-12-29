import { NextResponse } from "next/server";
import { readStoreAsync } from "@/lib/store-server";
import { getRuntimeModeInfo } from "@/lib/supabase";

export async function GET() {
  const store = await readStoreAsync();
  const publishedColors = store.colors.filter((c) => c.status === "published");
  const publishedColorIds = new Set(publishedColors.map((c) => c.id));
  const publishedProducts = store.products.filter((p) => p.status === "published");
  const publishedProductIds = new Set(publishedProducts.map((p) => p.id));
  const publicVariants = store.variants.filter(
    (v) =>
      publishedProductIds.has(v.productId) &&
      publishedColorIds.has(v.colorId) &&
      v.status !== "disabled"
  );
  const publishedPosts = store.posts.filter((p) => p.published);

  return NextResponse.json(
    {
      runtime: getRuntimeModeInfo(),
      settings: store.settings,
      colors: publishedColors,
      products: publishedProducts,
      variants: publicVariants,
      posts: publishedPosts,
      playlist: store.playlist.filter((t) => t.enabled),
    },
    {
      headers: {
        "Cache-Control": "public, s-maxage=30, stale-while-revalidate=300",
      },
    }
  );
}
