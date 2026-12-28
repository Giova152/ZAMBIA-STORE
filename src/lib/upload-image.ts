/**
 * Upload d'une image depuis le back-office vers /api/admin/upload
 * (Supabase Storage en production, public/images/uploads en local).
 */
export async function uploadAdminImage(file: File): Promise<{ url: string }> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Format non autorisé. Utilisez JPG, PNG ou WEBP.");
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error("Image trop lourde (maximum 5 Mo).");
  }

  const formData = new FormData();
  formData.append("file", file);

  const res = await fetch("/api/admin/upload", {
    method: "POST",
    body: formData,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(json.error || "Impossible d'envoyer l'image.");
  }
  if (!json.url) {
    throw new Error("Réponse d'upload invalide.");
  }
  return { url: String(json.url) };
}
