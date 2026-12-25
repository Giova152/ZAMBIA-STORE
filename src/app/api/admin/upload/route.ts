import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { getAdminSessionFromRequest } from "@/lib/auth-session";

const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};
const MAX_BYTES = 5 * 1024 * 1024; // 5 Mo max

export async function POST(req: NextRequest) {
  const session = getAdminSessionFromRequest(req);
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Accès administrateur requis." }, { status: 403 });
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

    const uploadDir = path.join(process.cwd(), "public", "images", "uploads");
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    const safeName = `prod-${Date.now()}-${Math.random().toString(36).slice(2, 7)}${ext}`;
    const bytes = await file.arrayBuffer();
    fs.writeFileSync(path.join(uploadDir, safeName), Buffer.from(bytes));

    return NextResponse.json({ url: `/images/uploads/${safeName}` }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/admin/upload]", err);
    return NextResponse.json({ error: "Erreur lors de l'upload de l'image." }, { status: 500 });
  }
}
