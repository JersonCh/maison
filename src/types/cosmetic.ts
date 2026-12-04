export const COSMETIC_CATEGORIES = [
  "Labios",
  "Rostro",
  "Ojos y Cejas",
  "Cuidado",
  "Otros",
] as const;

export type CosmeticCategory = (typeof COSMETIC_CATEGORIES)[number];

export type CosmeticLabel =
  | "ninguna"
  | "nuevo"
  | "mas_vendido"
  | "edicion_limitada";

const COSMETIC_LABEL_TEXT: Record<CosmeticLabel, string | null> = {
  ninguna: null,
  nuevo: "Nuevo",
  mas_vendido: "Más vendido",
  edicion_limitada: "Edición limitada",
};

export function obtenerEtiquetaCosmeticoTexto(
  label?: CosmeticLabel | null,
): string | null {
  if (!label) return null;
  return COSMETIC_LABEL_TEXT[label] ?? null;
}

export interface Cosmetic {
  id: number;
  slug: string;
  brand: string;
  name: string;
  category: CosmeticCategory;
  price: number;
  oldPrice?: number;
  description: string;
  characteristics: string;
  image: string;
  gallery: string[];
  label?: CosmeticLabel;
  featured?: boolean;
  active?: boolean;
  createdAt?: string;
}

export interface CosmeticAdminItem {
  id: number;
  marca_id: number;
  marca: string;
  nombre: string;
  slug: string;
  categoria: CosmeticCategory;
  precio: number;
  precio_referencia?: number | null;
  descripcion: string;
  caracteristicas: string;
  etiqueta_destacada: CosmeticLabel;
  activo: boolean;
  es_destacado: boolean;
  imagenes: string[];
  created_at?: string;
}

export interface DatosFormularioCosmetico {
  marca_id: number;
  nombre: string;
  slug?: string;
  categoria: CosmeticCategory;
  precio: number;
  precio_referencia?: number | null;
  descripcion?: string;
  caracteristicas?: string;
  etiqueta_destacada?: CosmeticLabel;
  activo: boolean;
  es_destacado?: boolean;
  fotos?: string[];
}
