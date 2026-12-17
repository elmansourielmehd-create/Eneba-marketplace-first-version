import { createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";

export type CartItem = {
  offerId: number;
  productName: string;
  slug: string;
  seller: string;
  price: number;
  quantity: number;
};

type CartValue = {
  items: CartItem[];
  add: (item: Omit<CartItem, "quantity">) => void;
  remove: (offerId: number) => void;
  clear: () => void;
  count: number;
  total: number;
};

const CartContext = createContext<CartValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(() => {
    try {
      return JSON.parse(localStorage.getItem("cart") ?? "[]");
    } catch {
      return [];
    }
  });

  // save the cart in the browser so it survives a page refresh
  useEffect(() => {
    localStorage.setItem("cart", JSON.stringify(items));
  }, [items]);

  function add(item: Omit<CartItem, "quantity">) {
    setItems((prev) => {
      const found = prev.find((i) => i.offerId === item.offerId);
      if (found) {
        return prev.map((i) =>
          i.offerId === item.offerId ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [...prev, { ...item, quantity: 1 }];
    });
  }

  function remove(offerId: number) {
    setItems((prev) => prev.filter((i) => i.offerId !== offerId));
  }

  function clear() {
    setItems([]);
  }

  const count = items.reduce((n, i) => n + i.quantity, 0);
  const total = items.reduce((n, i) => n + i.price * i.quantity, 0);

  return (
    <CartContext.Provider value={{ items, add, remove, clear, count, total }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}