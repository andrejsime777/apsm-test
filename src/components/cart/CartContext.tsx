"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, ReactNode } from "react";

export type CartDesignElement = {
  id: string;
  type: "text" | "sticker" | "photo";
  side: "front" | "back";
  content: string;
  x: number;
  y: number;
  width: number;
  rotation: number;
  color: string;
  fontSize: number;
  textLayout?: "straight" | "circle";
  textRadius?: number;
};

export type CartDesignSnapshot = {
  name: string;
  mode: "info" | "upload" | "custom";
  shape?: string;
  frontBg: string;
  backBg: string;
  accentColor: string;
  textColor: string;
  logoUrl: string | null;
  frontImage?: string | null;
  backImage?: string | null;
  /** legacy fixed spot (older carts) */
  qrPosition?: string;
  qrX?: number;
  qrY?: number;
  qrSide?: string;
  qrSize?: number;
  fields: Record<string, string>;
  elements?: CartDesignElement[];
};

export type CartItem = {
  key: string;
  productId: number;
  slug: string;
  name: string;
  price: number;
  image: string;
  quantity: number;
  design?: CartDesignSnapshot | null;
};

type CartContextValue = {
  items: CartItem[];
  addItem: (item: Omit<CartItem, "key">) => void;
  removeItem: (key: string) => void;
  updateQuantity: (key: string, quantity: number) => void;
  clearCart: () => void;
  totalItems: number;
  totalPrice: number;
};

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = "apsm_cart_v1";

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setItems(parsed.filter((item) => item && typeof item === "object" && typeof item.key === "string" && typeof item.productId === "number"));
        }
      }
    } catch {
      // ignore
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items, hydrated]);

  const addItem = useCallback((item: Omit<CartItem, "key">) => {
    const key = `${item.slug}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    setItems((prev) => [...prev, { ...item, key }]);
  }, []);

  const removeItem = useCallback((key: string) => {
    setItems((prev) => prev.filter((i) => i.key !== key));
  }, []);

  const updateQuantity = useCallback((key: string, quantity: number) => {
    setItems((prev) =>
      prev.map((i) => (i.key === key ? { ...i, quantity: Math.max(1, quantity) } : i)),
    );
  }, []);

  const clearCart = useCallback(() => setItems([]), []);

  const totalItems = useMemo(() => items.reduce((sum, i) => sum + i.quantity, 0), [items]);
  const totalPrice = useMemo(
    () => items.reduce((sum, i) => sum + i.quantity * i.price, 0),
    [items],
  );

  const value: CartContextValue = {
    items,
    addItem,
    removeItem,
    updateQuantity,
    clearCart,
    totalItems,
    totalPrice,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
