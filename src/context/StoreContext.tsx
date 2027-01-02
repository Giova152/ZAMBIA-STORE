"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  BlogPost,
  CartItem,
  Locale,
  MusicTrack,
  Product,
  ProductCategory,
  ProductVariant,
  ShippingAddress,
  StoreColor,
  StoreSettings,
  StoreUser,
} from "@/types/store";
import { DEFAULT_STORE_SETTINGS } from "@/lib/seed-data";
import { getSupabaseBrowserClient } from "@/lib/supabase";

interface RuntimeInfo {
  mode: "demo" | "supabase";
  paymentMode: string;
  videoApiConnected: boolean;
  socialApiConnected: boolean;
  emailApiConnected: boolean;
}

interface StoreContextValue {
  locale: Locale;
  setLocale: (l: Locale) => void;
  runtime: RuntimeInfo;
  settings: StoreSettings;
  loadingCatalog: boolean;
  colors: StoreColor[];
  products: Product[];
  variants: ProductVariant[];
  posts: BlogPost[];
  playlist: MusicTrack[];
  refreshCatalog: () => Promise<void>;
  cart: CartItem[];
  cartDrawerOpen: boolean;
  setCartDrawerOpen: (open: boolean) => void;
  addToCart: (item: Omit<CartItem, "id">, openDrawer?: boolean) => void;
  updateCartQuantity: (itemId: string, quantity: number) => void;
  removeFromCart: (itemId: string) => void;
  clearCart: () => void;
  cartCount: number;
  cartSubtotalCents: number;
  favorites: string[];
  toggleFavorite: (productId: string) => void;
  preferredCategory: ProductCategory | null;
  setPreferredCategory: (cat: ProductCategory | null) => void;
  clearPreferences: () => void;
  currentUser: StoreUser | null;
  authLoading: boolean;
  supabaseAuthEnabled: boolean;
  passwordRecovery: boolean;
  signUpCustomer: (params: {
    fullName: string;
    email: string;
    password: string;
    phone?: string;
  }) => Promise<{ ok: boolean; needsEmailConfirmation?: boolean; error?: string }>;
  signInCustomer: (params: {
    email: string;
    password: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  resetCustomerPassword: (email: string) => Promise<{ ok: boolean; error?: string }>;
  updateCustomerPassword: (
    newPassword: string
  ) => Promise<{ ok: boolean; error?: string }>;
  updateCustomerProfile: (params: {
    fullName: string;
    phone?: string;
    addresses?: ShippingAddress[];
  }) => Promise<{ ok: boolean; error?: string }>;
  loginDemoAccount: (role: "client" | "content_manager" | "admin", customEmail?: string, customName?: string) => void;
  logout: () => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const DEMO_USERS: Record<"client" | "content_manager" | "admin", StoreUser> = {
  client: {
    id: "usr-client-1",
    fullName: "Amina Banda",
    email: "client@zambia-store.demo",
    phone: "+229 01 97 00 00 00",
    role: "client",
    addresses: [
      {
        fullName: "Amina Banda",
        line1: "Rue des Cocotiers, Haie Vive",
        postalCode: "01 BP 1240",
        city: "Cotonou",
        country: "Bénin",
      },
    ],
    createdAt: "2026-11-10T08:00:00Z",
  },
  content_manager: {
    id: "usr-editor-1",
    fullName: "Chanda Mwila (Éditeur)",
    email: "contenu@zambia-store.demo",
    role: "content_manager",
    addresses: [],
    createdAt: "2026-11-05T08:00:00Z",
  },
  admin: {
    id: "usr-admin-1",
    fullName: "Admin ZAMBIA STORE",
    email: "admin@zambia-store.demo",
    phone: "+33 1 42 00 00 01",
    role: "admin",
    addresses: [],
    createdAt: "2026-11-01T08:00:00Z",
  },
};

const INACTIVITY_TIMEOUT_MS = 30 * 60 * 1000;

const STORAGE_KEYS = {
  locale: "zmb_locale_v1",
  cart: "zmb_cart_v1",
  favorites: "zmb_favorites_v1",
  user: "zmb_user_v1",
  lastActivity: "zmb_last_activity_v1",
  prefCat: "zmb_pref_category_v1",
  catalogCache: "zmb_catalog_cache_v1",
};

function touchUserActivity() {
  try {
    localStorage.setItem(STORAGE_KEYS.lastActivity, String(Date.now()));
  } catch {}
}

function isInactivityExpired(): boolean {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.lastActivity);
    if (!raw) return false;
    const ts = Number(raw);
    return Number.isFinite(ts) && Date.now() - ts > INACTIVITY_TIMEOUT_MS;
  } catch {
    return false;
  }
}

function clearAuthStorage() {
  try {
    localStorage.removeItem(STORAGE_KEYS.user);
    localStorage.removeItem(STORAGE_KEYS.lastActivity);
    for (let i = localStorage.length - 1; i >= 0; i -= 1) {
      const k = localStorage.key(i);
      if (k && k.startsWith("sb-") && k.endsWith("-auth-token")) {
        localStorage.removeItem(k);
      }
    }
  } catch {}
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("fr");
  const [runtime, setRuntime] = useState<RuntimeInfo>({
    mode: "demo",
    paymentMode: "sandbox",
    videoApiConnected: false,
    socialApiConnected: false,
    emailApiConnected: false,
  });
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [colors, setColors] = useState<StoreColor[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [variants, setVariants] = useState<ProductVariant[]>([]);
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [playlist, setPlaylist] = useState<MusicTrack[]>([]);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [preferredCategory, setPreferredCategoryState] = useState<ProductCategory | null>(null);
  const [currentUser, setCurrentUser] = useState<StoreUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [passwordRecovery, setPasswordRecovery] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const supabaseAuthEnabled = Boolean(getSupabaseBrowserClient());

  const applyCatalogPayload = useCallback((data: any) => {
    if (data.runtime) setRuntime(data.runtime);
    if (data.settings) setSettings(data.settings);
    setColors(data.colors || []);
    setProducts(data.products || []);
    setVariants(data.variants || []);
    setPosts(data.posts || []);
    setPlaylist(data.playlist || []);
  }, []);

  const fetchCatalog = useCallback(
    async (bypassEdgeCache = true) => {
      try {
        const res = await fetch(
          "/api/store",
          bypassEdgeCache ? { cache: "no-store" } : undefined
        );
        if (!res.ok) return;
        const data = await res.json();
        applyCatalogPayload(data);
        try {
          sessionStorage.setItem(
            STORAGE_KEYS.catalogCache,
            JSON.stringify({ savedAt: Date.now(), data })
          );
        } catch {}
      } catch (err) {
        console.error("[StoreContext] Failed to load catalog:", err);
      } finally {
        setLoadingCatalog(false);
      }
    },
    [applyCatalogPayload]
  );

  const refreshCatalog = useCallback(async () => {
    await fetchCatalog(true);
  }, [fetchCatalog]);

  useEffect(() => {
    // Affichage instantané depuis le cache de session s'il est disponible, puis rafraîchissement CDN en arrière-plan
    let hadCache = false;
    try {
      const raw = sessionStorage.getItem(STORAGE_KEYS.catalogCache);
      if (raw) {
        const parsed = JSON.parse(raw) as { savedAt: number; data: any };
        if (parsed?.data?.products?.length) {
          applyCatalogPayload(parsed.data);
          setLoadingCatalog(false);
          hadCache = true;
        }
      }
    } catch {}
    fetchCatalog(false).finally(() => {
      if (!hadCache) setLoadingCatalog(false);
    });
  }, [applyCatalogPayload, fetchCatalog]);

  useEffect(() => {
    try {
      const savedLocale = localStorage.getItem(STORAGE_KEYS.locale) as Locale | null;
      const supported: Locale[] = ["fr", "en", "es", "pt"];
      if (savedLocale && supported.includes(savedLocale)) {
        setLocaleState(savedLocale);
        document.documentElement.lang = savedLocale;
      } else {
        // Détection automatique : cookie pays/Accept-Language du middleware, puis navigateur
        const cookieMatch = document.cookie.match(/(?:^|;\s*)zmb_locale=([a-z]{2})/);
        const fromCookie = cookieMatch?.[1] as Locale | undefined;
        const navLang = (navigator.languages?.[0] || navigator.language || "fr")
          .slice(0, 2)
          .toLowerCase() as Locale;
        const autoLocale: Locale =
          fromCookie && supported.includes(fromCookie)
            ? fromCookie
            : supported.includes(navLang)
            ? navLang
            : "fr";
        setLocaleState(autoLocale);
        document.documentElement.lang = autoLocale;
      }

      const savedCart = localStorage.getItem(STORAGE_KEYS.cart);
      if (savedCart) setCart(JSON.parse(savedCart));

      const savedFavs = localStorage.getItem(STORAGE_KEYS.favorites);
      if (savedFavs) setFavorites(JSON.parse(savedFavs));

      const savedUser = localStorage.getItem(STORAGE_KEYS.user);
      if (savedUser && !getSupabaseBrowserClient()) {
        if (isInactivityExpired()) {
          clearAuthStorage();
        } else {
          setCurrentUser(JSON.parse(savedUser));
          touchUserActivity();
        }
      }

      const savedPref = localStorage.getItem(STORAGE_KEYS.prefCat) as ProductCategory | null;
      if (savedPref) setPreferredCategoryState(savedPref);
    } catch {
      // Ignore storage errors
    } finally {
      setHydrated(true);
    }
  }, []);

  // Synchronisation de session client réelle avec Supabase Auth
  useEffect(() => {
    const sb = getSupabaseBrowserClient();
    if (!sb) {
      setAuthLoading(false);
      return;
    }

    let mounted = true;

    if (isInactivityExpired()) {
      sb.auth.signOut({ scope: "local" }).catch(() => undefined);
      clearAuthStorage();
      setCurrentUser(null);
      setAuthLoading(false);
      return;
    }

    // Lien de réinitialisation : Supabase renvoie l'utilisateur sur /compte
    // avec #type=recovery (ou ?type=recovery). On force l'écran nouveau mot de passe.
    if (typeof window !== "undefined") {
      const hasRecoveryMarker =
        /(?:^|[#&?])type=recovery(?:&|$)/.test(
          `${window.location.search}${window.location.hash}`
        );
      if (hasRecoveryMarker) {
        setPasswordRecovery(true);
      }
    }

    const mapSupabaseUser = async (sbUser: {
      id: string;
      email?: string;
      created_at?: string;
      user_metadata?: Record<string, unknown>;
    }): Promise<StoreUser> => {
      const metaName =
        typeof sbUser.user_metadata?.full_name === "string"
          ? sbUser.user_metadata.full_name
          : "";
      const metaPhone =
        typeof sbUser.user_metadata?.phone === "string" ? sbUser.user_metadata.phone : undefined;

      let profileName = metaName;
      let profilePhone = metaPhone;
      let profileAddresses: ShippingAddress[] = [];
      try {
        const { data: prof } = await sb
          .from("profiles")
          .select("full_name, phone, addresses")
          .eq("id", sbUser.id)
          .maybeSingle();
        if (prof?.full_name) profileName = prof.full_name;
        if (prof?.phone) profilePhone = prof.phone;
        if (Array.isArray(prof?.addresses)) {
          profileAddresses = prof.addresses as ShippingAddress[];
        }
        if (!prof && sbUser.email) {
          // Crée le profil manquant pour les comptes Auth antérieurs / confirmés par e-mail
          await sb
            .from("profiles")
            .upsert(
              {
                id: sbUser.id,
                email: sbUser.email,
                full_name: metaName || sbUser.email.split("@")[0],
                phone: metaPhone || null,
                role: "client",
              },
              { onConflict: "id", ignoreDuplicates: true }
            )
            .then(() => undefined, () => undefined);
        }
      } catch {
        // Fallback silencieux sur metadata si table profiles inaccessible
      }

      return {
        id: sbUser.id,
        fullName: profileName || sbUser.email?.split("@")[0] || "Client ZAMBIA",
        email: sbUser.email || "",
        phone: profilePhone,
        role: "client",
        addresses: profileAddresses,
        createdAt: sbUser.created_at || new Date().toISOString(),
      };
    };

    // Restauration instantanée depuis le cache local si disponible
    try {
      const cached = localStorage.getItem(STORAGE_KEYS.user);
      if (cached) {
        const parsedUser = JSON.parse(cached) as StoreUser;
        if (parsedUser?.id && parsedUser?.email) {
          setCurrentUser(parsedUser);
        }
      }
    } catch {}

    Promise.race([
      sb.auth.getUser().catch(() => ({ data: { user: null }, error: new Error("timeout") })),
      new Promise<{ data: { user: null }; error: Error }>((resolve) =>
        setTimeout(() => resolve({ data: { user: null }, error: new Error("timeout") }), 5000)
      ),
    ])
      .then(async (res) => {
        if (!mounted) return;
        if (res.data?.user) {
          const mapped = await mapSupabaseUser(res.data.user);
          if (mounted) {
            setCurrentUser(mapped);
            try {
              localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(mapped));
            } catch {}
          }
        } else if (!("error" in res && res.error)) {
          // Ne pas effacer un utilisateur restauré localement si le navigateur ne peut pas joindre supabase.co
          const hasLocal = (() => {
            try {
              return Boolean(localStorage.getItem(STORAGE_KEYS.user));
            } catch {
              return false;
            }
          })();
          if (!hasLocal) setCurrentUser(null);
        }
      })
      .finally(() => {
        if (mounted) setAuthLoading(false);
      });

    const { data: authSub } = sb.auth.onAuthStateChange(async (event, session) => {
      if (!mounted) return;
      if (event === "PASSWORD_RECOVERY") {
        setPasswordRecovery(true);
      }
      if (session?.user) {
        const mapped = await mapSupabaseUser(session.user);
        if (mounted) {
          setCurrentUser(mapped);
          try {
            localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(mapped));
          } catch {}
        }
      } else if (event === "SIGNED_OUT") {
        setCurrentUser(null);
        try {
          localStorage.removeItem(STORAGE_KEYS.user);
        } catch {}
      }
    });

    return () => {
      mounted = false;
      authSub.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEYS.cart, JSON.stringify(cart));
    } catch {}
  }, [cart, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEYS.favorites, JSON.stringify(favorites));
    } catch {}
  }, [favorites, hydrated]);

  // Synchronisation hybride des favoris avec Supabase (public.user_favorites) dès connexion client
  useEffect(() => {
    if (!hydrated || !currentUser) return;
    const sb = getSupabaseBrowserClient();
    if (!sb) return;
    // Vérifier que l'ID est bien un UUID Supabase Auth
    if (!/^[0-9a-f-]{36}$/i.test(currentUser.id)) return;

    let active = true;
    (async () => {
      try {
        const { data, error } = await sb
          .from("user_favorites")
          .select("product_id")
          .eq("user_id", currentUser.id);
        if (error || !active) return;

        const remoteIds = (data || []).map((r: { product_id: string }) => r.product_id);
        let localIds: string[] = [];
        try {
          const raw = localStorage.getItem(STORAGE_KEYS.favorites);
          if (raw) localIds = JSON.parse(raw);
        } catch {}

        const merged = Array.from(new Set([...remoteIds, ...localIds]));
        const toUpload = localIds.filter((id) => !remoteIds.includes(id));

        if (toUpload.length > 0) {
          await sb.from("user_favorites").upsert(
            toUpload.map((product_id) => ({
              user_id: currentUser.id,
              product_id,
            })),
            { onConflict: "user_id,product_id" }
          );
        }

        if (active) {
          setFavorites(merged);
        }
      } catch {
        // Fallback silencieux sur favoris locaux
      }
    })();

    return () => {
      active = false;
    };
  }, [currentUser, hydrated]);

  const setLocale = useCallback((l: Locale) => {
    setLocaleState(l);
    try {
      localStorage.setItem(STORAGE_KEYS.locale, l);
      document.cookie = `zmb_locale=${l}; path=/; max-age=${60 * 60 * 24 * 180}; samesite=lax`;
      document.documentElement.lang = l;
    } catch {}
  }, []);

  const getVariantStock = useCallback(
    (variantId: string): number | null => {
      const variant = variants.find((v) => v.id === variantId);
      return variant ? variant.stock : null;
    },
    [variants]
  );

  const addToCart = useCallback((item: Omit<CartItem, "id">, openDrawer = true) => {
    setCart((prev) => {
      const stock = getVariantStock(item.variantId);
      const existing = prev.find(
        (c) =>
          c.variantId === item.variantId &&
          (c.customPrintText || "") === (item.customPrintText || "")
      );
      if (existing) {
        return prev.map((c) => {
          if (c.id !== existing.id) return c;
          const merged = c.quantity + item.quantity;
          const clamped = stock != null ? Math.max(1, Math.min(stock, merged)) : merged;
          return { ...c, quantity: clamped };
        });
      }
      const initialQty =
        stock != null ? Math.max(1, Math.min(stock, item.quantity)) : item.quantity;
      return [
        ...prev,
        {
          ...item,
          quantity: initialQty,
          id: `ci-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        },
      ];
    });
    if (openDrawer) {
      setCartDrawerOpen(true);
    }
  }, [getVariantStock]);

  const updateCartQuantity = useCallback((itemId: string, quantity: number) => {
    if (quantity <= 0) {
      setCart((prev) => prev.filter((c) => c.id !== itemId));
      return;
    }
    setCart((prev) =>
      prev.map((c) => {
        if (c.id !== itemId) return c;
        const stock = getVariantStock(c.variantId);
        const clamped = stock != null ? Math.max(1, Math.min(stock, quantity)) : quantity;
        return { ...c, quantity: clamped };
      })
    );
  }, [getVariantStock]);

  const removeFromCart = useCallback((itemId: string) => {
    setCart((prev) => prev.filter((c) => c.id !== itemId));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const toggleFavorite = useCallback(
    (productId: string) => {
      setFavorites((prev) => {
        const exists = prev.includes(productId);
        const next = exists ? prev.filter((id) => id !== productId) : [...prev, productId];

        const sb = getSupabaseBrowserClient();
        if (sb && currentUser && /^[0-9a-f-]{36}$/i.test(currentUser.id)) {
          if (exists) {
            sb.from("user_favorites")
              .delete()
              .eq("user_id", currentUser.id)
              .eq("product_id", productId)
              .then(() => undefined, () => undefined);
          } else {
            sb.from("user_favorites")
              .upsert(
                { user_id: currentUser.id, product_id: productId },
                { onConflict: "user_id,product_id" }
              )
              .then(() => undefined, () => undefined);
          }
        }

        return next;
      });
    },
    [currentUser]
  );

  const setPreferredCategory = useCallback((cat: ProductCategory | null) => {
    setPreferredCategoryState(cat);
    try {
      if (cat) localStorage.setItem(STORAGE_KEYS.prefCat, cat);
      else localStorage.removeItem(STORAGE_KEYS.prefCat);
    } catch {}
  }, []);

  const clearPreferences = useCallback(() => {
    setPreferredCategory(null);
  }, [setPreferredCategory]);

  const signUpCustomer = useCallback(
    async (params: {
      fullName: string;
      email: string;
      password: string;
      phone?: string;
    }): Promise<{ ok: boolean; needsEmailConfirmation?: boolean; error?: string }> => {
      const cleanEmail = params.email.trim().toLowerCase();
      const cleanName = params.fullName.trim();
      const cleanPhone = params.phone?.trim() || undefined;
      const sb = getSupabaseBrowserClient();

      if (!sb) {
        const localUser: StoreUser = {
          id: `usr-${Date.now()}`,
          fullName: cleanName || cleanEmail.split("@")[0],
          email: cleanEmail,
          phone: cleanPhone,
          role: "client",
          addresses: [],
          createdAt: new Date().toISOString(),
        };
        setCurrentUser(localUser);
        try {
          localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(localUser));
        } catch {}
        return { ok: true };
      }

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 15000);
      try {
        const res = await fetch("/api/auth/customer", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "signup",
            fullName: cleanName,
            email: cleanEmail,
            password: params.password,
            phone: cleanPhone,
          }),
          signal: controller.signal,
        });
        const data = (await res.json().catch(() => null)) as {
          ok?: boolean;
          error?: string;
          needsEmailConfirmation?: boolean;
          user?: StoreUser;
          session?: { access_token: string; refresh_token: string } | null;
        } | null;

        if (!res.ok || !data?.ok) {
          return {
            ok: false,
            error: data?.error || "Impossible de créer le compte pour le moment.",
          };
        }

        if (data.user) {
          setCurrentUser(data.user);
          touchUserActivity();
          try {
            localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(data.user));
          } catch {}
        }

        if (data.session) {
          sb.auth.setSession(data.session).catch(() => undefined);
        }

        return { ok: true, needsEmailConfirmation: Boolean(data.needsEmailConfirmation) };
      } catch (err) {
        const isAbort = err instanceof Error && err.name === "AbortError";
        return {
          ok: false,
          error: isAbort
            ? "La requête a pris trop de temps. Vérifiez votre connexion et réessayez."
            : "Erreur réseau lors de la création du compte. Veuillez réessayer.",
        };
      } finally {
        clearTimeout(timer);
      }
    },
    []
  );

  const signInCustomer = useCallback(
    async (params: {
      email: string;
      password: string;
    }): Promise<{ ok: boolean; error?: string }> => {
      const cleanEmail = params.email.trim().toLowerCase();
      const sb = getSupabaseBrowserClient();

      if (!sb) {
        const localUser: StoreUser = {
          id: `usr-${Date.now()}`,
          fullName: cleanEmail.split("@")[0],
          email: cleanEmail,
          role: "client",
          addresses: [],
          createdAt: new Date().toISOString(),
        };
        setCurrentUser(localUser);
        try {
          localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(localUser));
        } catch {}
        return { ok: true };
      }

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 15000);
      try {
        const res = await fetch("/api/auth/customer", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "login",
            email: cleanEmail,
            password: params.password,
          }),
          signal: controller.signal,
        });
        const data = (await res.json().catch(() => null)) as {
          ok?: boolean;
          error?: string;
          user?: StoreUser;
          session?: { access_token: string; refresh_token: string } | null;
        } | null;

        if (!res.ok || !data?.ok) {
          return {
            ok: false,
            error: data?.error || "E-mail ou mot de passe incorrect.",
          };
        }

        if (data.user) {
          setCurrentUser(data.user);
          touchUserActivity();
          try {
            localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(data.user));
          } catch {}
        }

        if (data.session) {
          sb.auth.setSession(data.session).catch(() => undefined);
        }

        return { ok: true };
      } catch (err) {
        const isAbort = err instanceof Error && err.name === "AbortError";
        return {
          ok: false,
          error: isAbort
            ? "La connexion a expiré. Vérifiez votre réseau et réessayez."
            : "Erreur réseau lors de la connexion. Veuillez réessayer.",
        };
      } finally {
        clearTimeout(timer);
      }
    },
    []
  );

  const resetCustomerPassword = useCallback(
    async (email: string): Promise<{ ok: boolean; error?: string }> => {
      const sb = getSupabaseBrowserClient();
      if (!sb) {
        return {
          ok: false,
          error: "La réinitialisation par e-mail nécessite Supabase Auth configuré.",
        };
      }

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 15000);
      try {
        const res = await fetch("/api/auth/customer", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "reset",
            email: email.trim().toLowerCase(),
          }),
          signal: controller.signal,
        });
        const data = (await res.json().catch(() => null)) as {
          ok?: boolean;
          error?: string;
        } | null;

        if (!res.ok || !data?.ok) {
          return {
            ok: false,
            error: data?.error || "Impossible d'envoyer le lien de réinitialisation.",
          };
        }
        return { ok: true };
      } catch (err) {
        const isAbort = err instanceof Error && err.name === "AbortError";
        return {
          ok: false,
          error: isAbort
            ? "La demande a expiré. Vérifiez votre réseau et réessayez."
            : "Erreur réseau. Veuillez réessayer.",
        };
      } finally {
        clearTimeout(timer);
      }
    },
    []
  );

  const updateCustomerPassword = useCallback(
    async (newPassword: string): Promise<{ ok: boolean; error?: string }> => {
      if (newPassword.length < 6) {
        return { ok: false, error: "Le mot de passe doit contenir au moins 6 caractères." };
      }
      const sb = getSupabaseBrowserClient();
      if (!sb) {
        return {
          ok: false,
          error: "La réinitialisation nécessite Supabase Auth configuré.",
        };
      }
      const { error } = await sb.auth.updateUser({ password: newPassword });
      if (error) {
        const msg = error.message.toLowerCase();
        if (msg.includes("should be different") || msg.includes("same password")) {
          return {
            ok: false,
            error: "Choisissez un mot de passe différent de l'ancien.",
          };
        }
        if (msg.includes("expired") || msg.includes("jwt")) {
          return {
            ok: false,
            error: "Le lien de réinitialisation a expiré. Demandez un nouveau lien.",
          };
        }
        return { ok: false, error: error.message };
      }
      setPasswordRecovery(false);
      try {
        window.history.replaceState(null, "", window.location.pathname);
      } catch {
        // Ignore
      }
      return { ok: true };
    },
    []
  );

  const updateCustomerProfile = useCallback(
    async (params: {
      fullName: string;
      phone?: string;
      addresses?: ShippingAddress[];
    }): Promise<{ ok: boolean; error?: string }> => {
      const cleanName = params.fullName.trim();
      const cleanPhone = params.phone?.trim() || undefined;
      if (cleanName.length < 2) {
        return { ok: false, error: "Le nom complet est requis." };
      }

      const sb = getSupabaseBrowserClient();
      if (!sb) {
        setCurrentUser((prev) => {
          if (!prev) return prev;
          const next: StoreUser = {
            ...prev,
            fullName: cleanName,
            phone: cleanPhone,
            addresses: params.addresses ?? prev.addresses,
          };
          try {
            localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(next));
          } catch {}
          return next;
        });
        return { ok: true };
      }

      try {
        const { data: userData, error: userError } = await sb.auth.getUser();
        if (userError || !userData.user) {
          return { ok: false, error: "Session expirée. Veuillez vous reconnecter." };
        }

        const payload: Record<string, unknown> = {
          id: userData.user.id,
          email: userData.user.email || "",
          full_name: cleanName,
          phone: cleanPhone || null,
        };
        if (params.addresses) {
          payload.addresses = params.addresses;
        }

        const { error } = await sb
          .from("profiles")
          .upsert(payload, { onConflict: "id" });
        if (error) {
          return { ok: false, error: "Impossible d'enregistrer vos informations." };
        }

        await sb.auth
          .updateUser({ data: { full_name: cleanName, phone: cleanPhone || "" } })
          .catch(() => undefined);

        setCurrentUser((prev) =>
          prev
            ? {
                ...prev,
                fullName: cleanName,
                phone: cleanPhone,
                addresses: params.addresses ?? prev.addresses,
              }
            : prev
        );
        return { ok: true };
      } catch {
        return { ok: false, error: "Erreur réseau. Veuillez réessayer." };
      }
    },
    []
  );

  const loginDemoAccount = useCallback(
    (role: "client" | "content_manager" | "admin", customEmail?: string, customName?: string) => {
      const base = DEMO_USERS[role];
      const user: StoreUser = {
        ...base,
        email: customEmail?.trim() || base.email,
        fullName: customName?.trim() || base.fullName,
      };
      setCurrentUser(user);
      touchUserActivity();
      try {
        localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(user));
      } catch {}
    },
    []
  );

  const logout = useCallback(() => {
    const sb = getSupabaseBrowserClient();
    if (sb) {
      sb.auth.signOut({ scope: "local" }).catch(() => undefined);
    }
    setCurrentUser(null);
    setPasswordRecovery(false);
    clearAuthStorage();
    try {
      window.history.replaceState(null, "", window.location.pathname);
    } catch {}
  }, []);

  // Déconnexion automatique après 30 minutes d'inactivité
  useEffect(() => {
    if (!hydrated || !currentUser) return;

    if (isInactivityExpired()) {
      logout();
      return;
    }

    let lastWrite = Date.now();
    touchUserActivity();

    const onActivity = () => {
      const now = Date.now();
      if (now - lastWrite > 30_000) {
        lastWrite = now;
        touchUserActivity();
      }
    };

    const onVisibilityOrInterval = () => {
      if (document.visibilityState === "hidden") return;
      if (isInactivityExpired()) {
        logout();
      }
    };

    window.addEventListener("pointerdown", onActivity, { passive: true });
    window.addEventListener("keydown", onActivity, { passive: true });
    window.addEventListener("scroll", onActivity, { passive: true });
    document.addEventListener("visibilitychange", onVisibilityOrInterval);
    const interval = window.setInterval(() => {
      if (isInactivityExpired()) logout();
    }, 30_000);

    return () => {
      window.removeEventListener("pointerdown", onActivity);
      window.removeEventListener("keydown", onActivity);
      window.removeEventListener("scroll", onActivity);
      document.removeEventListener("visibilitychange", onVisibilityOrInterval);
      window.clearInterval(interval);
    };
  }, [hydrated, currentUser, logout]);

  const cartCount = useMemo(() => cart.reduce((s, i) => s + i.quantity, 0), [cart]);
  const cartSubtotalCents = useMemo(
    () => cart.reduce((s, i) => s + i.unitPriceCents * i.quantity, 0),
    [cart]
  );

  const value: StoreContextValue = {
    locale,
    setLocale,
    runtime,
    settings,
    loadingCatalog,
    colors,
    products,
    variants,
    posts,
    playlist,
    refreshCatalog,
    cart,
    cartDrawerOpen,
    setCartDrawerOpen,
    addToCart,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    cartCount,
    cartSubtotalCents,
    favorites,
    toggleFavorite,
    preferredCategory,
    setPreferredCategory,
    clearPreferences,
    currentUser,
    authLoading,
    supabaseAuthEnabled,
    passwordRecovery,
    signUpCustomer,
    signInCustomer,
    resetCustomerPassword,
    updateCustomerPassword,
    updateCustomerProfile,
    loginDemoAccount,
    logout,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}
