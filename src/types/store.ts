export type Locale = "fr" | "en" | "es" | "pt";

export type StaffRole = "admin" | "catalog_manager" | "content_manager" | "order_manager";

export type UserRole = "client" | StaffRole;

export type ColorStatus = "draft" | "validated" | "published" | "archived";

export type GarmentSize = "XS" | "S" | "M" | "L" | "XL" | "XXL" | "XXXL" | "4XL";

export type GarmentStyle = "col_rond" | "col_v" | "oversize" | "polo";

export type ProductCategory = "classique" | "oversize" | "polo" | "capsule";

export type OrderStatus =
  | "brouillon"
  | "en_attente_paiement"
  | "payee"
  | "en_preparation"
  | "expediee"
  | "livree"
  | "annulee"
  | "remboursee";

export type TicketStatus = "nouveau" | "en_cours" | "reponse_envoyee" | "cloture";

export interface StoreColor {
  id: string;
  commercialName: string;
  commercialNameEn: string;
  hexCode: string;
  internalRef: string;
  status: ColorStatus;
  author: string;
  updatedAt: string;
}

export interface ProductVariant {
  id: string;
  productId: string;
  sku: string;
  size: GarmentSize;
  colorId: string;
  material: string;
  style: GarmentStyle;
  priceCents: number;
  stock: number;
  status: "active" | "out_of_stock" | "disabled";
}

export interface Product {
  id: string;
  slug: string;
  title: string;
  titleEn: string;
  subtitle: string;
  subtitleEn: string;
  description: string;
  descriptionEn: string;
  category: ProductCategory;
  status: "draft" | "published" | "archived";
  basePriceCents: number;
  grammageGsm: number;
  featured: boolean;
  isNew: boolean;
  validatedDesign: boolean;
  designMotif: "minimal" | "copper_crest" | "lusaka_lines" | "emerald_patch" | "atelier_back";
  careInstructions: string;
  careInstructionsEn: string;
  materialsAvailable: string[];
  stylesAvailable: GarmentStyle[];
  frontImage?: string;
  backImage?: string;
  createdAt: string;
}

export interface CartItem {
  id: string;
  productId: string;
  productSlug: string;
  productTitle: string;
  variantId: string;
  sku: string;
  size: GarmentSize;
  colorId: string;
  colorName: string;
  colorHex: string;
  material: string;
  style: GarmentStyle;
  quantity: number;
  unitPriceCents: number;
  customPrintText?: string;
  designMotif: Product["designMotif"];
}

export interface ShippingAddress {
  fullName: string;
  line1: string;
  line2?: string;
  postalCode: string;
  city: string;
  country: string;
}

export interface OrderItem {
  productId: string;
  variantId: string;
  productTitle: string;
  sku: string;
  size: GarmentSize;
  colorName: string;
  colorHex: string;
  material: string;
  style: GarmentStyle;
  customPrintText?: string;
  quantity: number;
  unitPriceCents: number;
}

export type PurchaseMotivation =
  | "style_quotidien"
  | "cadeau"
  | "qualite_matiere"
  | "edition_limitee"
  | "decouverte_marque";

export interface ConsumerStudyAnswer {
  motivation: PurchaseMotivation;
  note?: string;
  consentGiven: boolean;
  submittedAt: string;
}

export interface OrderTimelineStep {
  status: OrderStatus;
  label: string;
  date: string;
  completed: boolean;
}

export interface Order {
  id: string;
  reference: string;
  trackingToken: string;
  userId?: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  shippingAddress: ShippingAddress;
  items: OrderItem[];
  subtotalCents: number;
  shippingCents: number;
  discountCents: number;
  promoCode?: string;
  totalCents: number;
  currency: "EUR";
  status: OrderStatus;
  paymentMethod:
    | "stripe"
    | "feexpay_momo"
    | "demo_sandbox"
    | "mobile_money_demo"
    | "bank_transfer_demo";
  paymentRef: string;
  /** Motivation exprimée au checkout, utilisée pour personnaliser la carte de félicitations. */
  purchaseMotivation?: PurchaseMotivation;
  consumerAnswer?: ConsumerStudyAnswer;
  internalNotes: string;
  timeline: OrderTimelineStep[];
  createdAt: string;
}

export interface TicketAttachment {
  name: string;
  sizeBytes: number;
  mimeType: string;
}

export interface TicketMessage {
  id: string;
  senderRole: "client" | "admin";
  senderName: string;
  body: string;
  attachments?: TicketAttachment[];
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  ticketNumber: string;
  orderReference?: string;
  userId?: string;
  requesterName: string;
  requesterEmail: string;
  reason: "taille_echange" | "livraison" | "qualite_produit" | "personnalisation" | "autre";
  subject: string;
  status: TicketStatus;
  messages: TicketMessage[];
  createdAt: string;
  updatedAt: string;
}

export interface BlogPost {
  id: string;
  slug: string;
  category: "classique" | "oversize" | "entretien" | "atelier";
  published: boolean;
  coverAccent: string;
  coverImage?: string;
  readingTimeMin: number;
  createdAt: string;
  fr: {
    title: string;
    excerpt: string;
    content: string[];
  };
  en: {
    title: string;
    excerpt: string;
    content: string[];
  };
}

export interface StoreUser {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  role: UserRole;
  addresses: ShippingAddress[];
  createdAt: string;
}

export interface AuditLog {
  id: string;
  actorEmail: string;
  action: string;
  entityType: "product" | "variant" | "color" | "order" | "ticket" | "post" | "social" | "settings";
  entityId: string;
  details: string;
  createdAt: string;
}

export interface SocialQueueItem {
  id: string;
  platform: "instagram" | "facebook_group" | "tiktok" | "x";
  productSlug: string;
  caption: string;
  status: "queued" | "simulated_sent" | "manual_fallback";
  note: string;
  createdAt: string;
}

export interface MusicTrack {
  id: string;
  title: string;
  artist: string;
  license: string;
  bpm: number;
  mood: string;
  notes: number[];
  audioUrl?: string;
  enabled: boolean;
}

export interface PromoCode {
  code: string;
  discountPercent: number;
  active: boolean;
}

export interface StoreSettings {
  storeName: string;
  announcementFr: string;
  announcementEn: string;
  heroBadgeFr: string;
  heroTitleFr: string;
  heroSubtitleFr: string;
  freeShippingThresholdCents: number;
  standardShippingCents: number;
  flocageFeeCents: number;
  badgeFeeCents: number;
  promoCodes: PromoCode[];
  musicEnabled: boolean;
  retargetingEnabled: boolean;
  retargetingPromoCode: string;
  supportEmail: string;
  bankIban: string;
  bankBic: string;
  socialInstagram?: string;
  socialFacebook?: string;
  socialTiktok?: string;
  socialWhatsapp?: string;
  socialX?: string;
  categoryImages?: Partial<Record<ProductCategory, string>>;
}

export type ReviewStatus = "pending" | "published" | "hidden";

export interface ProductReview {
  id: string;
  productId: string;
  authorName: string;
  authorEmail: string;
  rating: 1 | 2 | 3 | 4 | 5;
  title: string;
  comment: string;
  verifiedPurchase: boolean;
  status: ReviewStatus;
  adminReply?: string;
  createdAt: string;
}

export interface StaffMember {
  id: string;
  fullName: string;
  email: string;
  role: StaffRole;
  passwordHash: string;
  active: boolean;
  createdAt: string;
}

export interface RuntimeStoreData {
  /** Horodatage de la dernière purge des données de démo / stocks factices du seed. */
  seedSanitizedAt?: string;
  settings: StoreSettings;
  colors: StoreColor[];
  products: Product[];
  variants: ProductVariant[];
  orders: Order[];
  tickets: SupportTicket[];
  posts: BlogPost[];
  reviews?: ProductReview[];
  staff?: StaffMember[];
  users: StoreUser[];
  auditLogs: AuditLog[];
  socialQueue: SocialQueueItem[];
  playlist: MusicTrack[];
}
