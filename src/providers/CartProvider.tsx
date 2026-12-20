"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { useSession } from "@/lib/auth-client";
import { normalizeAppRole } from "@/lib/roles";
import { getCart } from "@/services/catalog";
import type { Cart } from "@/types/catalog";

export interface CartContextValue {
  cart: Cart | null;
  itemCount: number;
  applyCart: (updatedCart: Cart) => void;
  refreshCart: () => void;
}

interface CartSnapshot {
  userId: string | null;
  cart: Cart | null;
}

const CartContext = createContext<CartContextValue | null>(null);

/**
 * Keeps the storefront cart summary in sync with the signed-in
 * NORMAL_USER's backend cart. Other roles and guests never call the
 * NORMAL_USER-only cart endpoint, and mutations call `applyCart` with
 * the cart returned by the backend so the Navbar badge updates without
 * a reload.
 */
export function CartProvider({ children }: { children: ReactNode }) {
  const { data: session, isPending } = useSession();
  const user = session?.user;
  const userId = user?.id ?? null;
  const isNormalUser =
    Boolean(userId) && normalizeAppRole(user?.role) === "NORMAL_USER";

  const [snapshot, setSnapshot] = useState<CartSnapshot>({
    userId: null,
    cart: null,
  });
  const [requestToken, setRequestToken] = useState(0);

  useEffect(() => {
    if (isPending || !isNormalUser || !userId) {
      return;
    }

    let cancelled = false;

    getCart()
      .then((result) => {
        if (!cancelled) {
          setSnapshot({ userId, cart: result });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSnapshot({ userId, cart: null });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [isPending, isNormalUser, userId, requestToken]);

  const activeCart =
    isNormalUser && userId && snapshot.userId === userId
      ? snapshot.cart
      : null;

  const applyCart = useCallback(
    (updatedCart: Cart) => {
      if (isNormalUser && userId) {
        setSnapshot({ userId, cart: updatedCart });
      }
    },
    [isNormalUser, userId]
  );

  const refreshCart = useCallback(() => {
    setRequestToken((current) => current + 1);
  }, []);

  const value = useMemo<CartContextValue>(
    () => ({
      cart: activeCart,
      itemCount: Math.max(0, activeCart?.totalQuantity ?? 0),
      applyCart,
      refreshCart,
    }),
    [activeCart, applyCart, refreshCart]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCartContext(): CartContextValue {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error("useCartContext must be used within a CartProvider.");
  }

  return context;
}
