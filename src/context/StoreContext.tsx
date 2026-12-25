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
  StoreColor,
  StoreSettings,
  StoreUser,
} from "@/types/store";
import { DEFAULT_STORE_SETTINGS } from "@/lib/seed-data";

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
  loginDemoAccount: (role: "client" | "content_manager" | "admin", customEmail?: string, customName?: string) => void;
  logout: () => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const DEMO_USERS: Record<"client" | "content_manager" | "admin", StoreUser> = {
  client: {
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

const STORAGE_KEYS = {
  locale: "zmb_locale_v1",
  cart: "zmb_cart_v1",
  favorites: "zmb_favorites_v1",
  user: "zmb_user_v1",
  prefCat: "zmb_pref_category_v1",
};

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
  const [hydrated, setHydrated] = useState(false);

  const refreshCatalog = useCallback(async () => {
    try {
      setLoadingCatalog(true);
      const res = await fetch("/api/store", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      setRuntime(data.runtime);
      if (data.settings) setSettings(data.settings);
      setColors(data.colors || []);
      setProducts(data.products || []);
      setVariants(data.variants || []);
      setPosts(data.posts || []);
      setPlaylist(data.playlist || []);
    } catch (err) {
      console.error("[StoreContext] Failed to load catalog:", err);
    } finally {
      setLoadingCatalog(false);
    }
  }, []);

  useEffect(() => {
    refreshCatalog();
  }, [refreshCatalog]);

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
      if (savedUser) setCurrentUser(JSON.parse(savedUser));

      const savedPref = localStorage.getItem(STORAGE_KEYS.prefCat) as ProductCategory | null;
      if (savedPref) setPreferredCategoryState(savedPref);
    } catch {
      // Ignore storage errors
    } finally {
      setHydrated(true);
    }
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

  const setLocale = useCallback((l: Locale) => {
    setLocaleState(l);
    try {
      localStorage.setItem(STORAGE_KEYS.locale, l);
      document.cookie = `zmb_locale=${l}; path=/; max-age=${60 * 60 * 24 * 180}; samesite=lax`;
      document.documentElement.lang = l;
    } catch {}
  }, []);

  const addToCart = useCallback((item: Omit<CartItem, "id">, openDrawer = true) => {
    setCart((prev) => {
      const existing = prev.find(
        (c) =>
          c.variantId === item.variantId &&
          (c.customPrintText || "") === (item.customPrintText || "")
      );
      if (existing) {
        return prev.map((c) =>
          c.id === existing.id ? { ...c, quantity: c.quantity + item.quantity } : c
        );
      }
      return [
        ...prev,
        {
          ...item,
          id: `ci-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        },
      ];
    });
    if (openDrawer) {
      setCartDrawerOpen(true);
    }
  }, []);

  const updateCartQuantity = useCallback((itemId: string, quantity: number) => {
    if (quantity <= 0) {
      setCart((prev) => prev.filter((c) => c.id !== itemId));
      return;
    }
    setCart((prev) => prev.map((c) => (c.id === itemId ? { ...c, quantity } : c)));
  }, []);

  const removeFromCart = useCallback((itemId: string) => {
    setCart((prev) => prev.filter((c) => c.id !== itemId));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const toggleFavorite = useCallback((productId: string) => {
    setFavorites((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
  }, []);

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

  const loginDemoAccount = useCallback(
    (role: "client" | "content_manager" | "admin", customEmail?: string, customName?: string) => {
      const base = DEMO_USERS[role];
      const user: StoreUser = {
        ...base,
        email: customEmail?.trim() || base.email,
        fullName: customName?.trim() || base.fullName,
      };
      setCurrentUser(user);
      try {
        localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(user));
      } catch {}
    },
    []
  );

  const logout = useCallback(() => {
    setCurrentUser(null);
    try {
      localStorage.removeItem(STORAGE_KEYS.user);
    } catch {}
  }, []);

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
