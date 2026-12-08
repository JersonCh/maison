import { useEffect, useState } from "react";
import { useStore } from "@nanostores/react";
import type { CartItem } from "@/types/cart";
import { $cart } from "./cartStore";

const EMPTY_CART: CartItem[] = [];

export function useHydratedCart(): CartItem[] {
  const cart = useStore($cart);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setHydrated(true);
  }, []);

  return hydrated ? cart : EMPTY_CART;
}
