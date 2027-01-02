import {
  GarmentSize,
  GarmentStyle,
  Product,
  ProductVariant,
  RuntimeStoreData,
  StoreColor,
  StoreSettings,
} from "@/types/store";
import {
  AMBIENT_TRACK_AUDIO,
  resolveAmbientAudioUrl,
} from "@/lib/ambient-tracks";

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  storeName: "ZAMBIA STORE",
  announcementFr: "Livraison offerte dès 52 500 FCFA • Flocage Atelier Sur-Mesure • Garanti 30 jours satisfait ou remboursé",
  announcementEn: "Free Shipping from 52,500 FCFA • Custom Atelier Print • 30-Day Money-Back Guarantee",
  heroBadgeFr: "Maison Textile Africaine {year}",
  heroTitleFr: "Le coton africain taillé pour durer.",
  heroSubtitleFr:
    "Coton peigné d'Afrique, coupes oversize lourdes 260g et polos d'atelier. Teintes terre & cuivre de Lusaka, Cotonou et Abidjan, avec flocage personnalisé en direct.",
  freeShippingThresholdCents: 8000,
  standardShippingCents: 490,
  flocageFeeCents: 500,
  badgeFeeCents: 300,
  promoCodes: [
    { code: "ZAMBIA10", discountPercent: 10, active: true },
    { code: "ATELIER15", discountPercent: 15, active: true },
  ],
  musicEnabled: true,
  retargetingEnabled: true,
  retargetingPromoCode: "ZAMBIA10",
  supportEmail: "sav@zambia-store.com",
  bankIban: "BJ66 BJ06 1010 0100 1234 5678 9012",
  bankBic: "CORIBJBJXXX",
  socialInstagram: "https://instagram.com",
  socialFacebook: "https://facebook.com",
  socialTiktok: "https://tiktok.com",
  socialWhatsapp: "https://wa.me/2290100000000",
  socialX: "",
  categoryImages: {
    classique: "/images/tee-lusaka-black.jpg",
    oversize: "/images/tee-kafue-emerald.jpg",
    polo: "/images/polo-atelier-navy.jpg",
    capsule: "/images/tee-copper-classic.jpg",
  },
};

const INITIAL_COLORS: StoreColor[] = [
  {
    id: "col-obsidian",
    commercialName: "Noir Obsidienne",
    commercialNameEn: "Obsidian Black",
    hexCode: "#18181B",
    internalRef: "ZMB-COL-001",
    status: "published",
    author: "admin@zambia-store.demo",
    updatedAt: "2026-12-10T10:00:00Z",
  },
  {
    id: "col-copper",
    commercialName: "Cuivre Lusaka",
    commercialNameEn: "Lusaka Copper",
    hexCode: "#C86D3B",
    internalRef: "ZMB-COL-002",
    status: "published",
    author: "admin@zambia-store.demo",
    updatedAt: "2026-12-10T10:00:00Z",
  },
  {
    id: "col-emerald",
    commercialName: "Émeraude Kafue",
    commercialNameEn: "Kafue Emerald",
    hexCode: "#1F4E43",
    internalRef: "ZMB-COL-003",
    status: "published",
    author: "admin@zambia-store.demo",
    updatedAt: "2026-12-10T10:00:00Z",
  },
  {
    id: "col-sand",
    commercialName: "Sable Victoria",
    commercialNameEn: "Victoria Sand",
    hexCode: "#D9CBB5",
    internalRef: "ZMB-COL-004",
    status: "published",
    author: "admin@zambia-store.demo",
    updatedAt: "2026-12-10T10:00:00Z",
  },
  {
    id: "col-chalk",
    commercialName: "Craie Atelier",
    commercialNameEn: "Atelier Chalk",
    hexCode: "#F4F1EA",
    internalRef: "ZMB-COL-005",
    status: "published",
    author: "admin@zambia-store.demo",
    updatedAt: "2026-12-10T10:00:00Z",
  },
  {
    id: "col-indigo",
    commercialName: "Indigo Zambezi",
    commercialNameEn: "Zambezi Indigo",
    hexCode: "#263859",
    internalRef: "ZMB-COL-006",
    status: "published",
    author: "admin@zambia-store.demo",
    updatedAt: "2026-12-10T10:00:00Z",
  },
  {
    id: "col-rouge-turc",
    commercialName: "Rouge Turc",
    commercialNameEn: "Turkish Red",
    hexCode: "#A61C24",
    internalRef: "ZMB-COL-007",
    status: "published",
    author: "admin@zambia-store.demo",
    updatedAt: "2026-12-20T14:30:00Z",
  },
  {
    id: "col-rouge-vigne",
    commercialName: "Rouge Vigne",
    commercialNameEn: "Vineyard Red",
    hexCode: "#6B1D2F",
    internalRef: "ZMB-COL-008",
    status: "published",
    author: "admin@zambia-store.demo",
    updatedAt: "2026-12-20T14:35:00Z",
  },
  {
    id: "col-safran",
    commercialName: "Jaune Safran",
    commercialNameEn: "Saffron Yellow",
    hexCode: "#D99B26",
    internalRef: "ZMB-COL-009",
    status: "published",
    author: "admin@zambia-store.demo",
    updatedAt: "2026-12-20T14:40:00Z",
  },
  {
    id: "col-ochre",
    commercialName: "Ocre Savane (À valider)",
    commercialNameEn: "Savanna Ochre (Pending)",
    hexCode: "#B8863B",
    internalRef: "ZMB-COL-010",
    status: "draft",
    author: "admin@zambia-store.demo",
    updatedAt: "2026-12-22T14:30:00Z",
  },
];

const INITIAL_PRODUCTS: Product[] = [
  {
    id: "prod-lusaka-classic",
    slug: "tee-shirt-classique-lusaka",
    title: "Tee-shirt Classique Lusaka",
    titleEn: "Lusaka Classic T-Shirt",
    subtitle: "Coupe droite structurée • Coton bio peigné 210 g/m²",
    subtitleEn: "Structured regular fit • 210 gsm organic combed cotton",
    description:
      "Notre pièce signature pensée pour le quotidien. Confectionnée en coton biologique peigné au toucher dense et respirant, avec finitions double couture et col bord-côte indéformable. Personnalisable selon votre coupe, matière et coloris validé.",
    descriptionEn:
      "Our signature everyday essential crafted from dense, breathable organic combed cotton with reinforced double stitching and a stay-flat ribbed collar. Customizable by fit, fabric, and validated colorway.",
    category: "classique",
    status: "published",
    basePriceCents: 3400,
    grammageGsm: 210,
    featured: true,
    isNew: true,
    validatedDesign: true,
    designMotif: "copper_crest",
    careInstructions: "Lavage machine 30°C sur l'envers. Ne pas sécher en tambour. Repassage doux.",
    careInstructionsEn: "Machine wash 30°C inside out. Do not tumble dry. Low iron.",
    materialsAvailable: ["Coton bio peigné", "Polyester technique", "Lin naturel", "Coton Stretch"],
    stylesAvailable: ["col_rond", "col_v", "oversize", "polo"],
    createdAt: "2026-11-15T09:00:00Z",
  },
  {
    id: "prod-kafue-oversize",
    slug: "tee-shirt-oversize-kafue-heavy",
    title: "Tee-shirt Oversize Kafue Heavy",
    titleEn: "Kafue Heavy Oversize T-Shirt",
    subtitle: "Épaules tombantes • Jersey lourd 260 g/m²",
    subtitleEn: "Dropped shoulders • 260 gsm heavyweight jersey",
    description:
      "Une silhouette ample et architecturale taillée dans un jersey lourd 260 g/m² au tombé impeccable. Idéal pour un vestiaire urbain contemporain avec une broderie discrète inspirée des lignes du fleuve Kafue.",
    descriptionEn:
      "An architectural boxy silhouette cut from 260 gsm heavyweight jersey for crisp drape. Built for contemporary streetwear with subtle tone-on-tone Kafue River line art.",
    category: "oversize",
    status: "published",
    basePriceCents: 4400,
    grammageGsm: 260,
    featured: true,
    isNew: true,
    validatedDesign: true,
    designMotif: "lusaka_lines",
    careInstructions: "Lavage délicat 30°C. Séchage à plat recommandé pour préserver le grammage.",
    careInstructionsEn: "Gentle wash 30°C. Dry flat to preserve heavyweight structure.",
    materialsAvailable: ["Coton lourd 260g", "Coton bio peigné", "Coton Stretch", "Lin naturel"],
    stylesAvailable: ["oversize", "col_rond", "col_v"],
    createdAt: "2026-11-20T09:00:00Z",
  },
  {
    id: "prod-atelier-polo",
    slug: "polo-atelier-copper",
    title: "Polo Atelier Copper",
    titleEn: "Atelier Copper Polo",
    subtitle: "Maille piquée respirante • 230 g/m²",
    subtitleEn: "Breathable piqué knit • 230 gsm",
    description:
      "L'élégance décontractée signée ZAMBIA STORE. Maille piquée fine 230 g/m², patte de boutonnage ton sur ton et écusson minimaliste brodé cœur.",
    descriptionEn:
      "Relaxed elegance by ZAMBIA STORE. Fine 230 gsm piqué knit, tonal placket, and minimalist embroidered chest emblem.",
    category: "polo",
    status: "published",
    basePriceCents: 5200,
    grammageGsm: 230,
    featured: true,
    isNew: false,
    validatedDesign: true,
    designMotif: "emerald_patch",
    careInstructions: "Lavage 30°C cycle doux. Séchage sur cintre.",
    careInstructionsEn: "Wash at 30°C gentle cycle. Hang dry.",
    materialsAvailable: ["Coton piqué", "Coton bio peigné"],
    stylesAvailable: ["polo"],
    createdAt: "2026-11-28T09:00:00Z",
  },
  {
    id: "prod-victoria-vneck",
    slug: "tee-shirt-col-v-victoria",
    title: "Tee-shirt Col V Victoria Soft",
    titleEn: "Victoria Soft V-Neck T-Shirt",
    subtitle: "Encolure V nette • Coton-lin fluide 195 g/m²",
    subtitleEn: "Clean V-neck • 195 gsm fluid cotton-linen",
    description:
      "Pensé pour les journées chaudes et les superpositions légères. Son mélange coton-lin 195 g/m² offre une douceur immédiate et une excellente tenue au lavage.",
    descriptionEn:
      "Designed for warm days and effortless layering. Our 195 gsm cotton-linen blend delivers instant softness and lasting shape.",
    category: "classique",
    status: "published",
    basePriceCents: 3800,
    grammageGsm: 195,
    featured: false,
    isNew: false,
    validatedDesign: true,
    designMotif: "minimal",
    careInstructions: "Lavage 30°C. Repassage vapeur légère.",
    careInstructionsEn: "Wash at 30°C. Light steam iron.",
    materialsAvailable: ["Coton-lin respirant", "Coton bio peigné"],
    stylesAvailable: ["col_v", "col_rond"],
    createdAt: "2026-12-01T09:00:00Z",
  },
  {
    id: "prod-zambezi-capsule",
    slug: "capsule-zambezi-atelier-back",
    title: "Capsule Zambezi Atelier",
    titleEn: "Zambezi Atelier Capsule Tee",
    subtitle: "Édition validée • Imprimé dos graphique 240 g/m²",
    subtitleEn: "Curated edition • 240 gsm graphic back print",
    description:
      "Issue de notre collection capsule en série maîtrisée, cette pièce associe un jersey épais 240 g/m² à un visuel typographique ZAMBIA ATELIER haute tenue.",
    descriptionEn:
      "From our limited curated capsule, combining 240 gsm heavyweight cotton with a high-definition ZAMBIA ATELIER graphic back print.",
    category: "capsule",
    status: "published",
    basePriceCents: 4900,
    grammageGsm: 240,
    featured: true,
    isNew: true,
    validatedDesign: true,
    designMotif: "atelier_back",
    careInstructions: "Lavage 30°C sur l'envers. Ne pas repasser directement sur le motif.",
    careInstructionsEn: "Wash 30°C inside out. Do not iron directly on print.",
    materialsAvailable: ["Coton lourd 260g", "Coton bio peigné", "Coton Stretch", "Lin naturel"],
    stylesAvailable: ["oversize", "col_rond", "col_v"],
    createdAt: "2026-12-08T09:00:00Z",
  },
  {
    id: "prod-sand-oversize",
    slug: "tee-shirt-oversize-minimal-sand",
    title: "Tee-shirt Oversize Minimal",
    titleEn: "Minimal Oversize T-Shirt",
    subtitle: "Volume équilibré • Jersey brossé 250 g/m²",
    subtitleEn: "Balanced volume • 250 gsm brushed jersey",
    description:
      "Sans logo apparent, uniquement la qualité de la coupe et de la matière. Conçu pour être porté tel quel ou personnalisé avec votre texte discret côté cœur.",
    descriptionEn:
      "Zero loud branding—pure drape and fabric craft. Built to wear blank or customized with subtle chest lettering.",
    category: "oversize",
    status: "published",
    basePriceCents: 4200,
    grammageGsm: 250,
    featured: false,
    isNew: true,
    validatedDesign: true,
    designMotif: "minimal",
    careInstructions: "Lavage 30°C avec couleurs similaires.",
    careInstructionsEn: "Wash at 30°C with similar colors.",
    materialsAvailable: ["Coton lourd 260g", "Coton bio peigné"],
    stylesAvailable: ["oversize"],
    createdAt: "2026-12-12T09:00:00Z",
  },
];

const GARMENT_SIZES: GarmentSize[] = ["XS", "S", "M", "L", "XL", "XXL", "XXXL", "4XL"];

/** Stock de départ propre et uniforme pour toutes les variantes actives. */
export const DEFAULT_VARIANT_STOCK = 20;

/**
 * Ancienne formule de stock pseudo-aléatoire du seed de démonstration.
 * Sert uniquement à repérer les stocks jamais modifiés par l'admin pour les
 * remettre à une valeur propre (sans écraser les stocks réellement ajustés).
 */
function legacySeedStock(v: ProductVariant): number {
  const sIdx = GARMENT_SIZES.indexOf(v.size);
  if (sIdx < 0) return -1;
  const hash =
    v.productId.length * 7 +
    v.colorId.length * 13 +
    sIdx * 17 +
    v.style.length * 5 +
    v.material.length * 3;
  const isOutOfStock = v.size === "4XL" && v.colorId === "col-chalk";
  const isLowStock = v.size === "XS" && v.colorId === "col-copper";
  return isOutOfStock ? 0 : isLowStock ? 2 : (hash % 18) + 4;
}

function buildInitialVariants(): ProductVariant[] {
  const sizes = GARMENT_SIZES;
  const publishedColorIds = [
    "col-obsidian",
    "col-copper",
    "col-emerald",
    "col-indigo",
    "col-rouge-turc",
    "col-rouge-vigne",
    "col-safran",
    "col-sand",
    "col-chalk",
  ];
  const variants: ProductVariant[] = [];

  for (const product of INITIAL_PRODUCTS) {
    const productColors =
      product.category === "polo"
        ? ["col-obsidian", "col-emerald", "col-chalk", "col-indigo", "col-rouge-vigne"]
        : publishedColorIds;

    for (const style of product.stylesAvailable) {
      for (const material of product.materialsAvailable) {
        for (const colorId of productColors) {
          for (let sIdx = 0; sIdx < sizes.length; sIdx++) {
            const size = sizes[sIdx];
            const materialDelta =
              material === "Coton lourd 260g"
                ? 400
                : material === "Lin naturel" || material === "Coton-lin respirant"
                ? 300
                : material === "Coton Stretch"
                ? 250
                : material === "Polyester technique"
                ? 150
                : material === "Coton piqué"
                ? 200
                : 0;
            const sizeDelta = size === "XXL" || size === "XXXL" || size === "4XL" ? 200 : 0;
            const styleDelta = style === "oversize" ? 300 : style === "polo" ? 500 : 0;

            const stock = DEFAULT_VARIANT_STOCK;

            const shortProd = product.id.replace("prod-", "").slice(0, 4).toUpperCase();
            const shortCol = colorId.replace("col-", "").replace("-", "").slice(0, 4).toUpperCase();
            const shortStyle = style.replace("_", "").slice(0, 3).toUpperCase();
            const shortMat = material.includes("lourd")
              ? "HVY"
              : material.includes("Polyester")
              ? "PLY"
              : material.includes("Stretch")
              ? "STR"
              : material.includes("Lin") || material.includes("lin")
              ? "LIN"
              : material.includes("piqué")
              ? "PIQ"
              : "BIO";

            variants.push({
              id: `var-${product.id}-${style}-${shortMat}-${shortCol}-${size}`.toLowerCase(),
              productId: product.id,
              sku: `ZMB-${shortProd}-${shortStyle}-${shortMat}-${shortCol}-${size}`,
              size,
              colorId,
              material,
              style,
              priceCents: product.basePriceCents + materialDelta + sizeDelta + styleDelta,
              stock,
              status: "active",
            });
          }
        }
      }
    }
  }

  return variants;
}

const DEMO_ORDER_IDS = new Set(["ord-demo-001", "ord-demo-002"]);
const DEMO_TICKET_IDS = new Set(["tkt-demo-001"]);
const DEMO_USER_IDS = new Set(["usr-admin-1", "usr-editor-1", "usr-client-1"]);
const DEMO_AUDIT_IDS = new Set(["log-1", "log-2"]);
const DEMO_SOCIAL_IDS = new Set(["soc-1", "soc-2"]);
const DEMO_REVIEW_IDS = new Set(["rev-1", "rev-2", "rev-3"]);

/**
 * Retire les enregistrements de démonstration (commandes, tickets, avis, etc.)
 * issus du seed initial afin que le back-office et les statistiques ne
 * contiennent que des données réelles.
 */
export function stripDemoSeedData(data: RuntimeStoreData): RuntimeStoreData {
  const alreadySanitized = Boolean(data.seedSanitizedAt);
  const variants = alreadySanitized
    ? data.variants || []
    : (data.variants || []).map((v) => {
        if (v.status === "disabled") return v;
        if (v.stock !== legacySeedStock(v)) return v;
        return { ...v, stock: DEFAULT_VARIANT_STOCK, status: "active" as const };
      });

  const playlist = (data.playlist || []).map((track) => ({
    ...track,
    audioUrl: resolveAmbientAudioUrl(track) || AMBIENT_TRACK_AUDIO[track.id],
    license:
      track.audioUrl && !track.license.includes("ZAMBIA STORE")
        ? track.license
        : "Création originale ZAMBIA STORE — utilisation libre",
  }));

  return {
    ...data,
    seedSanitizedAt: data.seedSanitizedAt || new Date().toISOString(),
    variants,
    playlist,
    orders: (data.orders || []).filter(
      (o) => !DEMO_ORDER_IDS.has(o.id) && !o.id.startsWith("ord-demo-")
    ),
    tickets: (data.tickets || []).filter(
      (t) => !DEMO_TICKET_IDS.has(t.id) && !t.id.startsWith("tkt-demo-")
    ),
    users: (data.users || []).filter(
      (u) =>
        !DEMO_USER_IDS.has(u.id) &&
        !u.email.toLowerCase().endsWith("@zambia-store.demo")
    ),
    auditLogs: (data.auditLogs || []).filter((l) => !DEMO_AUDIT_IDS.has(l.id)),
    socialQueue: (data.socialQueue || []).filter((s) => !DEMO_SOCIAL_IDS.has(s.id)),
    reviews: (data.reviews || []).filter((r) => !DEMO_REVIEW_IDS.has(r.id)),
  };
}

export function createSeedStoreData(): RuntimeStoreData {
  return stripDemoSeedData(buildSeedStoreData());
}

function buildSeedStoreData(): RuntimeStoreData {
  const variants = buildInitialVariants();

  return {
    settings: DEFAULT_STORE_SETTINGS,
    colors: INITIAL_COLORS,
    products: INITIAL_PRODUCTS,
    variants,
    orders: [
      {
        id: "ord-demo-001",
        reference: "ZMB-2026-1042",
        trackingToken: "trk-zmb-1042-demo",
        userId: "usr-client-1",
        customerName: "Amina Banda",
        customerEmail: "client@zambia-store.demo",
        customerPhone: "+33 6 12 34 56 78",
        shippingAddress: {
          fullName: "Amina Banda",
          line1: "Rue des Cocotiers, Haie Vive",
          postalCode: "01 BP 1240",
          city: "Cotonou",
          country: "Bénin",
        },
        items: [
          {
            productId: "prod-kafue-oversize",
            variantId: variants.find((v) => v.productId === "prod-kafue-oversize" && v.size === "M")?.id || "var-demo-1",
            productTitle: "Tee-shirt Oversize Kafue Heavy",
            sku: "ZMB-KAFU-OVE-HVY-OBS-M",
            size: "M",
            colorName: "Noir Obsidienne",
            colorHex: "#18181B",
            material: "Coton lourd 260g",
            style: "oversize",
            quantity: 2,
            unitPriceCents: 5100,
          },
        ],
        subtotalCents: 10200,
        shippingCents: 0,
        discountCents: 1020,
        promoCode: "ZAMBIA10",
        totalCents: 9180,
        currency: "EUR",
        status: "en_preparation",
        paymentMethod: "demo_sandbox",
        paymentRef: "SBX-994821",
        consumerAnswer: {
          motivation: "qualite_matiere",
          note: "J'apprécie le grammage lourd 260g.",
          consentGiven: true,
          submittedAt: "2026-12-22T15:10:00Z",
        },
        internalNotes: "Commande de démonstration prioritaire — vérification broderie OK.",
        timeline: [
          { status: "payee", label: "Paiement sandbox confirmé", date: "2026-12-22T15:10:00Z", completed: true },
          { status: "en_preparation", label: "En préparation à l'atelier", date: "2026-12-23T09:30:00Z", completed: true },
          { status: "expediee", label: "Expédiée", date: "", completed: false },
          { status: "livree", label: "Livrée", date: "", completed: false },
        ],
        createdAt: "2026-12-22T15:10:00Z",
      },
      {
        id: "ord-demo-002",
        reference: "ZMB-2026-1038",
        trackingToken: "trk-zmb-1038-demo",
        userId: "usr-client-1",
        customerName: "Amina Banda",
        customerEmail: "client@zambia-store.demo",
        shippingAddress: {
          fullName: "Amina Banda",
          line1: "Rue des Cocotiers, Haie Vive",
          postalCode: "01 BP 1240",
          city: "Cotonou",
          country: "Bénin",
        },
        items: [
          {
            productId: "prod-lusaka-classic",
            variantId: variants.find((v) => v.productId === "prod-lusaka-classic" && v.size === "L")?.id || "var-demo-2",
            productTitle: "Tee-shirt Classique Lusaka",
            sku: "ZMB-LUSA-COL-BIO-COP-L",
            size: "L",
            colorName: "Cuivre Lusaka",
            colorHex: "#C86D3B",
            material: "Coton bio peigné",
            style: "col_rond",
            customPrintText: "LUSAKA 26",
            quantity: 1,
            unitPriceCents: 3400,
          },
        ],
        subtotalCents: 3400,
        shippingCents: 490,
        discountCents: 0,
        totalCents: 3890,
        currency: "EUR",
        status: "livree",
        paymentMethod: "demo_sandbox",
        paymentRef: "SBX-993102",
        internalNotes: "Livré sans incident.",
        timeline: [
          { status: "payee", label: "Paiement sandbox confirmé", date: "2026-12-12T11:20:00Z", completed: true },
          { status: "en_preparation", label: "En préparation à l'atelier", date: "2026-12-13T08:00:00Z", completed: true },
          { status: "expediee", label: "Expédiée (Colissimo Démo)", date: "2026-12-14T14:00:00Z", completed: true },
          { status: "livree", label: "Livrée", date: "2026-12-16T10:15:00Z", completed: true },
        ],
        createdAt: "2026-12-12T11:20:00Z",
      },
    ],
    tickets: [
      {
        id: "tkt-demo-001",
        ticketNumber: "SAV-2026-019",
        orderReference: "ZMB-2026-1042",
        userId: "usr-client-1",
        requesterName: "Amina Banda",
        requesterEmail: "client@zambia-store.demo",
        reason: "taille_echange",
        subject: "Question sur la coupe Oversize taille M vs L",
        status: "en_cours",
        messages: [
          {
            id: "msg-1",
            senderRole: "client",
            senderName: "Amina Banda",
            body: "Bonjour, j'ai commandé le Kafue Heavy en taille M. Est-il encore possible de vérifier la largeur d'épaules avant expédition ?",
            createdAt: "2026-12-23T11:05:00Z",
          },
          {
            id: "msg-2",
            senderRole: "admin",
            senderName: "Équipe SAV ZAMBIA STORE",
            body: "Bonjour Amina ! La taille M en coupe Oversize mesure 55 cm d'épaule à épaule. Souhaitez-vous conserver le M ou passer sur un S ?",
            createdAt: "2026-12-23T12:20:00Z",
          },
        ],
        createdAt: "2026-12-23T11:05:00Z",
        updatedAt: "2026-12-23T12:20:00Z",
      },
    ],
    posts: [
      {
        id: "post-1",
        slug: "guide-grammage-tee-shirt-classique",
        category: "classique",
        published: true,
        coverAccent: "#C86D3B",
        readingTimeMin: 4,
        createdAt: "2026-12-02T10:00:00Z",
        fr: {
          title: "Comment choisir le grammage idéal pour un tee-shirt classique ?",
          excerpt:
            "De 180 à 260 g/m², découvrez comment le poids du coton transforme le tombé, la respirabilité et la longévité de vos pièces.",
          content: [
            "Le grammage d'un tee-shirt, exprimé en grammes par mètre carré (g/m²), est l'un des meilleurs indicateurs de sa tenue dans le temps. Chez ZAMBIA STORE, chaque fiche produit affiche clairement le grammage réel issu de nos données atelier.",
            "Autour de 195 à 210 g/m², on obtient un tee-shirt classique polyvalent, opaque et respirant : idéal pour un col rond ou un col V porté toute l'année.",
            "À partir de 240 à 260 g/m², le jersey devient structuré. C'est la base parfaite pour une coupe oversize aux épaules tombantes qui conserve son volume lavage après lavage.",
          ],
        },
        en: {
          title: "How to Choose the Right Fabric Weight (GSM) for a Classic T-Shirt",
          excerpt:
            "From 180 to 260 gsm, learn how cotton weight shapes drape, breathability, and long-term durability.",
          content: [
            "Fabric weight, measured in grams per square meter (gsm), is one of the clearest indicators of how a t-shirt drapes and lasts. At ZAMBIA STORE, every product sheet displays verified atelier gsm data.",
            "Between 195 and 210 gsm, you get a versatile, opaque, breathable classic tee ideal for year-round crew neck or V-neck wear.",
            "At 240 to 260 gsm, heavyweight jersey creates clean architectural structure—perfect for dropped-shoulder oversize fits that hold their shape wash after wash.",
          ],
        },
      },
      {
        id: "post-2",
        slug: "maitriser-la-coupe-oversize-au-quotidien",
        category: "oversize",
        published: true,
        coverAccent: "#1F4E43",
        readingTimeMin: 3,
        createdAt: "2026-12-09T10:00:00Z",
        fr: {
          title: "Maîtriser la coupe Oversize sans perdre en élégance",
          excerpt:
            "Proportions, choix des teintes minérales et associations : nos 3 règles pour structurer une silhouette oversize.",
          content: [
            "Contrairement aux idées reçues, un vrai tee-shirt oversize ne consiste pas simplement à prendre deux tailles au-dessus. La coupe Kafue Heavy est patronnée avec une emmanchure abaissée et une longueur équilibrée.",
            "Pour un rendu soigné, privilégiez des teintes profondes ou minérales comme Noir Obsidienne, Émeraude Kafue ou Sable Victoria.",
            "Associez-le à un pantalon droit structuré ou un chino légèrement fuselé afin de créer un contraste net entre le volume du haut et la ligne de jambe.",
          ],
        },
        en: {
          title: "Styling an Oversize T-Shirt with Clean Proportions",
          excerpt:
            "Proportions, mineral palettes, and pairing tips: three simple rules to elevate your oversize silhouette.",
          content: [
            "A true oversize t-shirt isn't just sizing up twice. Our Kafue Heavy fit is patterned with dropped shoulders and a balanced hem length.",
            "For an elevated look, lean into mineral and deep tones like Obsidian Black, Kafue Emerald, or Victoria Sand.",
            "Pair it with straight-leg trousers or tapered chinos to balance the upper volume with a crisp silhouette.",
          ],
        },
      },
      {
        id: "post-3",
        slug: "entretenir-ses-couleurs-et-broderies",
        category: "entretien",
        published: true,
        coverAccent: "#263859",
        readingTimeMin: 3,
        createdAt: "2026-12-16T10:00:00Z",
        fr: {
          title: "5 gestes simples pour préserver l'éclat de vos tee-shirts",
          excerpt:
            "Température de lavage, séchage à l'air libre et soin des personnalisations : prolongez la vie de vos vêtements.",
          content: [
            "Retournez systématiquement vos tee-shirts avant de les placer en machine à 30°C. Ce réflexe protège à la fois les fibres du coton bio et vos personnalisations.",
            "Évitez le sèche-linge : la chaleur excessive fragilise le bord-côte du col et accélère le rétrécissement.",
            "Privilégiez un séchage à plat pour les grammages lourds (240–260 g/m²) afin de préserver la ligne d'épaules.",
          ],
        },
        en: {
          title: "5 Simple Habits to Keep Your T-Shirts Looking Brand New",
          excerpt:
            "Wash temperatures, air drying, and custom print care: extend the life of your favorite pieces.",
          content: [
            "Always turn tees inside out and wash at 30°C. This protects organic cotton fibers as well as custom lettering and prints.",
            "Skip the tumble dryer: high heat weakens ribbed collars and causes premature shrinkage.",
            "Dry heavyweight pieces (240–260 gsm) flat to maintain crisp shoulder geometry.",
          ],
        },
      },
      {
        id: "post-4",
        slug: "coulisses-palette-couleurs-zambia-store",
        category: "atelier",
        published: true,
        coverAccent: "#B8863B",
        readingTimeMin: 4,
        createdAt: "2026-12-20T10:00:00Z",
        fr: {
          title: "Dans les coulisses de notre nuancier Cuivre & Émeraude",
          excerpt:
            "Comment chaque teinte ZAMBIA STORE reçoit son nom commercial, sa référence interne et sa validation atelier.",
          content: [
            "Chez ZAMBIA STORE, aucune couleur n'est publiée au hasard. Chaque teinte est référencée par un code interne, un code HEX vérifié et un nom commercial validé dans notre back-office.",
            "Notre palette s'inspire des matières minérales et paysages emblématiques : le Cuivre Lusaka, l'Émeraude Kafue et le Sable Victoria.",
            "Cette rigueur garantit une cohérence parfaite entre l'aperçu en ligne, la personnalisation et le stock réel par variante.",
          ],
        },
        en: {
          title: "Behind Our Copper & Emerald Color Palette",
          excerpt:
            "How every ZAMBIA STORE shade receives its commercial name, internal reference, and atelier validation.",
          content: [
            "At ZAMBIA STORE, no shade goes live without validation. Every color carries an internal reference, verified HEX value, and commercial name approved in our back-office.",
            "Our palette draws from iconic mineral and natural tones: Lusaka Copper, Kafue Emerald, and Victoria Sand.",
            "This discipline ensures visual consistency across product previews, customization, and variant-level inventory.",
          ],
        },
      },
    ],
    users: [
      {
        id: "usr-admin-1",
        fullName: "Admin ZAMBIA STORE",
        email: "admin@zambia-store.demo",
        phone: "+33 1 42 00 00 01",
        role: "admin",
        addresses: [],
        createdAt: "2026-11-01T08:00:00Z",
      },
      {
        id: "usr-editor-1",
        fullName: "Chanda Mwila (Éditeur)",
        email: "contenu@zambia-store.demo",
        role: "content_manager",
        addresses: [],
        createdAt: "2026-11-05T08:00:00Z",
      },
      {
        id: "usr-client-1",
        fullName: "Amina Banda",
        email: "client@zambia-store.demo",
        phone: "+33 6 12 34 56 78",
        role: "client",
        addresses: [
          {
            fullName: "Amina Banda",
            line1: "24 Rue des Archives",
            postalCode: "75004",
            city: "Paris",
            country: "France",
          },
        ],
        createdAt: "2026-11-10T08:00:00Z",
      },
    ],
    auditLogs: [
      {
        id: "log-1",
        actorEmail: "admin@zambia-store.demo",
        action: "color.published",
        entityType: "color",
        entityId: "col-copper",
        details: "Validation et publication du coloris Cuivre Lusaka (#C86D3B)",
        createdAt: "2026-12-10T10:00:00Z",
      },
      {
        id: "log-2",
        actorEmail: "admin@zambia-store.demo",
        action: "order.status_updated",
        entityType: "order",
        entityId: "ZMB-2026-1042",
        details: "Passage du statut de payee vers en_preparation",
        createdAt: "2026-12-23T09:30:00Z",
      },
    ],
    socialQueue: [
      {
        id: "soc-1",
        platform: "instagram",
        productSlug: "tee-shirt-oversize-kafue-heavy",
        caption:
          "Nouveau drop : Kafue Heavy 260 g/m² en Émeraude Kafue et Cuivre Lusaka. Personnalisable dès maintenant sur ZAMBIA STORE.",
        status: "simulated_sent",
        note: "Connectez vos clés API Meta Graph pour publier automatiquement.",
        createdAt: "2026-12-21T16:00:00Z",
      },
      {
        id: "soc-2",
        platform: "facebook_group",
        productSlug: "capsule-zambezi-atelier-back",
        caption: "Découvrez notre Capsule Zambezi Atelier en édition maîtrisée.",
        status: "manual_fallback",
        note: "Publication directe dans les groupes Facebook restreinte par les API officielles : utilisez le partage manuel / copier le lien.",
        createdAt: "2026-12-22T18:00:00Z",
      },
    ],
    reviews: [
      {
        id: "rev-1",
        productId: "prod-lusaka-classic",
        authorName: "Amina B.",
        authorEmail: "client@zambia-store.demo",
        rating: 5,
        title: "Coton épais et coupe impeccable",
        comment:
          "La teinte Cuivre Lusaka est magnifique en vrai, le col tient parfaitement après plusieurs lavages.",
        verifiedPurchase: true,
        status: "published",
        adminReply: "Merci beaucoup Amina ! Ravi que la teinte Cuivre Lusaka vous plaise.",
        createdAt: "2026-12-18T14:20:00Z",
      },
      {
        id: "rev-2",
        productId: "prod-kafue-oversize",
        authorName: "Koffi M.",
        authorEmail: "koffi.m@exemple.com",
        rating: 5,
        title: "Le 260 g/m² fait vraiment la différence",
        comment:
          "Tombé structuré sans être trop lourd. Le flocage au dos est super net.",
        verifiedPurchase: true,
        status: "published",
        createdAt: "2026-12-20T10:15:00Z",
      },
      {
        id: "rev-3",
        productId: "prod-polo-atelier",
        authorName: "Sarah D.",
        authorEmail: "sarah.d@exemple.com",
        rating: 4,
        title: "Très chic, taille légèrement ajustée",
        comment:
          "Finition du col piqué irréprochable. Je conseille de prendre sa taille habituelle ou une au-dessus pour plus d'aisance.",
        verifiedPurchase: true,
        status: "published",
        createdAt: "2026-12-21T16:40:00Z",
      },
    ],
    playlist: [
      {
        id: "trk-1",
        title: "Lusaka Sunset (Ambient Loop)",
        artist: "ZAMBIA STORE Studio",
        license: "Création originale ZAMBIA STORE — utilisation libre",
        bpm: 78,
        mood: "Warm Chill",
        notes: [261.63, 329.63, 392.0, 493.88, 392.0, 329.63],
        audioUrl: "/audio/lusaka-sunset.wav",
        enabled: true,
      },
      {
        id: "trk-2",
        title: "Kafue Morning Breeze",
        artist: "ZAMBIA STORE Studio",
        license: "Création originale ZAMBIA STORE — utilisation libre",
        bpm: 84,
        mood: "Soft Acoustic",
        notes: [293.66, 369.99, 440.0, 554.37, 440.0, 369.99],
        audioUrl: "/audio/kafue-morning-breeze.wav",
        enabled: true,
      },
      {
        id: "trk-3",
        title: "Atelier Velvet",
        artist: "ZAMBIA STORE Studio",
        license: "Création originale ZAMBIA STORE — utilisation libre",
        bpm: 72,
        mood: "Minimal Lounge",
        notes: [220.0, 261.63, 329.63, 392.0, 329.63, 261.63],
        audioUrl: "/audio/atelier-velvet.wav",
        enabled: true,
      },
    ],
  };
}
