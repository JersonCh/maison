import type { Product } from "./product";
import type { Cosmetic } from "./cosmetic";

export type CartItemKind = "perfume" | "cosmetico";

export interface CartItem {
  id: number;
  size: string;
  qty: number;
  kind?: CartItemKind;
}

export interface CartLine extends CartItem {
  kind: CartItemKind;
  name: string;
  brand: string;
  image: string;
  slug: string;
  category?: string;
  price: number;
  product?: Product;
  cosmetic?: Cosmetic;
}
