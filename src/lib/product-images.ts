import { Product } from "@/types/store";

export interface ProductMediaSet {
  front: string;
  back: string;
  alt: string;
}

const COLOR_IMAGE_MAP: Record<string, string> = {
  "col-obsidian": "/images/tee-lusaka-black.jpg",
  "col-emerald": "/images/tee-kafue-emerald.jpg",
  "col-copper": "/images/tee-copper-classic.jpg",
  "col-indigo": "/images/polo-atelier-navy.jpg",
  "col-sand": "/images/tee-sand-back.jpg",
  "col-chalk": "/images/tee-sand-back.jpg",
};

export function getProductMedia(
  product: Pick<Product, "id" | "category" | "title" | "frontImage" | "backImage">,
  colorId?: string
): ProductMediaSet {
  // Si des photos personnalisées ont été importées depuis /admin, les utiliser en priorité
  if (product.frontImage) {
    return {
      front: product.frontImage,
      back: product.backImage || product.frontImage,
      alt: product.title,
    };
  }
  // Polo always leads with navy polo studio photo unless user picked a specific color
  if (product.category === "polo") {
    return {
      front:
        colorId && colorId !== "col-indigo" && COLOR_IMAGE_MAP[colorId]
          ? COLOR_IMAGE_MAP[colorId]
          : "/images/polo-atelier-navy.jpg",
      back: "/images/tee-sand-back.jpg",
      alt: product.title,
    };
  }

  if (colorId && COLOR_IMAGE_MAP[colorId]) {
    return {
      front: COLOR_IMAGE_MAP[colorId],
      back: "/images/tee-sand-back.jpg",
      alt: product.title,
    };
  }

  // Default signature studio photo per product
  if (product.id === "prod-kafue-oversize") {
    return {
      front: "/images/tee-kafue-emerald.jpg",
      back: "/images/tee-sand-back.jpg",
      alt: product.title,
    };
  }
  if (product.id === "prod-victoria-vneck") {
    return {
      front: "/images/tee-copper-classic.jpg",
      back: "/images/tee-sand-back.jpg",
      alt: product.title,
    };
  }
  if (product.id === "prod-sand-oversize") {
    return {
      front: "/images/tee-sand-back.jpg",
      back: "/images/tee-kafue-emerald.jpg",
      alt: product.title,
    };
  }
  if (product.id === "prod-zambezi-capsule") {
    return {
      front: "/images/tee-lusaka-black.jpg",
      back: "/images/tee-sand-back.jpg",
      alt: product.title,
    };
  }

  return {
    front: "/images/tee-lusaka-black.jpg",
    back: "/images/tee-sand-back.jpg",
    alt: product.title,
  };
}
