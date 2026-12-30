import type { StaffRole } from "@/types/store";

export const STAFF_ROLES: readonly StaffRole[] = [
  "admin",
  "catalog_manager",
  "content_manager",
  "order_manager",
];

export function isStaffRole(value: unknown): value is StaffRole {
  return (
    typeof value === "string" &&
    (STAFF_ROLES as readonly string[]).includes(value)
  );
}

export const STAFF_ROLE_LABELS: Record<StaffRole, string> = {
  admin: "Administrateur",
  catalog_manager: "Gestionnaire catalogue",
  content_manager: "Gestionnaire de contenu",
  order_manager: "Gestionnaire commandes & SAV",
};

export const STAFF_ROLE_SHORT_LABELS: Record<StaffRole, string> = {
  admin: "Administrateur",
  catalog_manager: "Catalogue",
  content_manager: "Contenu & Social",
  order_manager: "Commandes & SAV",
};

export const STAFF_ROLE_DESCRIPTIONS: Record<StaffRole, string> = {
  admin:
    "Accès complet : produits, blog, commandes, revenus, clients, paramètres et équipe.",
  catalog_manager:
    "Gère les produits, couleurs, stocks et avis. Ne voit ni commandes, ni revenus, ni clients, ni paramètres, ni équipe.",
  content_manager:
    "Gère le blog et les réseaux sociaux. Ne voit ni produits, ni commandes, ni revenus, ni clients, ni paramètres, ni équipe.",
  order_manager:
    "Prépare et expédie les commandes (statuts, adresses) et répond aux tickets SAV. Ne voit ni les revenus globaux, ni les paramètres, ni le catalogue, ni l'équipe.",
};

export type AdminTabId =
  | "dashboard"
  | "products"
  | "colors"
  | "orders"
  | "tickets"
  | "reviews"
  | "content"
  | "settings"
  | "audit";

export const ADMIN_TAB_ROLES: Record<AdminTabId, readonly StaffRole[]> = {
  dashboard: ["admin"],
  products: ["admin", "catalog_manager"],
  colors: ["admin", "catalog_manager"],
  orders: ["admin", "order_manager"],
  tickets: ["admin", "order_manager"],
  reviews: ["admin", "catalog_manager"],
  content: ["admin", "content_manager"],
  settings: ["admin"],
  audit: ["admin"],
};

export function isAdminTabId(value: string | null): value is AdminTabId {
  return Boolean(value && value in ADMIN_TAB_ROLES);
}

export function canAccessAdminTab(
  role: StaffRole,
  tab: string | null
): tab is AdminTabId {
  return isAdminTabId(tab) && ADMIN_TAB_ROLES[tab].includes(role);
}

export function getDefaultAdminTab(role: StaffRole): AdminTabId {
  if (role === "catalog_manager") return "products";
  if (role === "content_manager") return "content";
  if (role === "order_manager") return "orders";
  return "dashboard";
}

export function resolveAdminTab(
  role: StaffRole,
  requested: string | null
): AdminTabId {
  return canAccessAdminTab(role, requested)
    ? requested
    : getDefaultAdminTab(role);
}

const CONTENT_MANAGER_ACTIONS = new Set([
  "create_post",
  "update_post",
  "delete_post",
  "queue_social",
]);

const CATALOG_MANAGER_ACTIONS = new Set([
  "create_product",
  "toggle_product_status",
  "update_product",
  "delete_product",
  "update_variant_stock",
  "upsert_color",
  "moderate_review",
  "delete_review",
]);

const ORDER_MANAGER_ACTIONS = new Set([
  "update_order_status",
  "update_order",
  "reply_ticket",
]);

export function canPerformAdminAction(
  role: StaffRole,
  action: string
): boolean {
  if (role === "admin") return true;
  if (role === "content_manager") return CONTENT_MANAGER_ACTIONS.has(action);
  if (role === "catalog_manager") return CATALOG_MANAGER_ACTIONS.has(action);
  if (role === "order_manager") return ORDER_MANAGER_ACTIONS.has(action);
  return false;
}
