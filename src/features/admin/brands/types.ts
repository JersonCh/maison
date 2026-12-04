import type { CommercialType } from "@/types/product";

export type FiltroLinea =
  | "todas"
  | "disenador"
  | "arabe"
  | "nicho"
  | "cosmeticos";

export interface BadgeLinea {
  label: string;
  className: string;
}

export function getBadgeLinea(
  tipo: CommercialType,
  enPerfumes = true,
): BadgeLinea {
  if (!enPerfumes) {
    return {
      label: "Solo Cosméticos",
      className: "brand-badge--cosmeticos",
    };
  }
  switch (tipo) {
    case "arabe":
      return {
        label: "Árabe",
        className: "brand-badge--arabe",
      };
    case "nicho":
      return {
        label: "Nicho",
        className: "brand-badge--nicho",
      };
    case "disenador":
    default:
      return {
        label: "Diseñador",
        className: "brand-badge--disenador",
      };
  }
}
