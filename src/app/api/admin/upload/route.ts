import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { getAdminSessionFromRequest } from "@/lib/auth-session";
import { getSupabaseAdminClient } from "@/lib/supabase";

const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};
const MAX_BYTES = 5 * 1024 * 1024; // 5 Mo max

export async function POST(req: NextRequest) {
  const session = getAdminSessionFromRequest(req);
  if (!session || !["admin", "content_manager"].includes(session.role)) {
    return NextResponse.json(
      { error: "Accès administrateur ou gestionnaire de contenu requis." },
      { status: 403 }
    );
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: "Aucun fichier image reçu." }, { status: 400 });
    }

    const ext = ALLOWED_TYPES[file.type];
    if (!ext) {
      return NextResponse.json(
        { error: "Format non autorisé. Utilisez JPG, PNG ou WEBP." },
        { status: 400 }
      );
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "Image trop lourde (maximum 5 Mo)." },
        { status: 400 }
      );
    }

    const safeName = `prod-${Date.now()}-${Math.random().toString(36).slice(2, 7)}${ext}`;
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // 1. Priorité production (Vercel) : upload permanent vers Supabase Storage (bucket public `product-images`)
    const sb = getSupabaseAdminClient();
    if (sb) {
      const { error: uploadErr } = await sb.storage
        .from("product-images")
        .upload(safeName, buffer, {
          contentType: file.type,
          cacheControl: "31536000",
          upsert: true,
        });

      if (!uploadErr) {
        const { data: pub } = sb.storage.from("product-images").getPublicUrl(safeName);
        return NextResponse.json({ url: pub.publicUrl, storage: "supabase" }, { status: 201 });
      }
      console.error("[Supabase Storage] Erreur upload:", uploadErr.message);
    }

    // 2. Développement local : écriture dans public/images/uploads
    try {
      const uploadDir = path.join(process.cwd(), "public", "images", "uploads");
      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
      }
      fs.writeFileSync(path.join(uploadDir, safeName), buffer);
      return NextResponse.json({ url: `/images/uploads/${safeName}`, storage: "local" }, { status: 201 });
    } catch {
      return NextResponse.json(
        {
          error:
            "Stockage cloud non activé : ajoutez SUPABASE_SERVICE_ROLE_KEY dans Vercel pour héberger vos photos sur Supabase Storage.",
        },
        { status: 503 }
      );
    }
  } catch (err) {
    console.error("[POST /api/admin/upload]", err);
    return NextResponse.json({ error: "Erreur lors de l'upload de l'image." }, { status: 500 });
  }
}
