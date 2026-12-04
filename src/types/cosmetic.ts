export const COSMETIC_CATEGORIES = [
  "Labiales",
  "Rubores",
  "Bases y Correctores",
  "Polvos e Iluminadores",
  "Delineadores",
  "Cejas",
  "Sombras y Máscaras",
  "Skincare",
  "Sets y Accesorios",
] as const;

export type CosmeticCategory = (typeof COSMETIC_CATEGORIES)[number];

const LEGACY_CATEGORY_MAP: Record<string, CosmeticCategory> = {
  Labios: "Labiales",
  Rostro: "Rubores",
  "Ojos y Cejas": "Cejas",
  Cuidado: "Skincare",
  Otros: "Sets y Accesorios",
};

export function normalizarCategoriaCosmetico(
  valor?: string | null,
): CosmeticCategory {
  if (valor && (COSMETIC_CATEGORIES as readonly string[]).includes(valor)) {
    return valor as CosmeticCategory;
  }
  if (valor && valor in LEGACY_CATEGORY_MAP) {
    return LEGACY_CATEGORY_MAP[valor];
  }
  return "Labiales";
}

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
