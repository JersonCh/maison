import {
  COSMETIC_CATEGORIES,
  type Cosmetic,
  type CosmeticCategory,
  type CosmeticLabel,
} from "@/types/cosmetic";

const DEFAULT_COSMETIC_IMAGE = "/assets/imagenxdefecto.svg";

function normalizarCategoriaCosmetico(valor?: string | null): CosmeticCategory {
  if (valor && (COSMETIC_CATEGORIES as readonly string[]).includes(valor)) {
    return valor as CosmeticCategory;
  }
  return "Otros";
}

function normalizarEtiquetaCosmetico(valor?: string | null): CosmeticLabel {
  if (
    valor === "nuevo" ||
    valor === "mas_vendido" ||
    valor === "edicion_limitada"
  ) {
    return valor;
  }
  return "ninguna";
}

function convertirCentimosASoles(centimos?: number | null): number {
  return Number((Number(centimos || 0) / 100).toFixed(2));
}

function mapearFilaACosmetico(fila: any, imagenes: string[]): Cosmetic {
  const galeriaLimpia = imagenes.filter(Boolean);
  const galeriaFinal =
    galeriaLimpia.length > 0 ? galeriaLimpia : [DEFAULT_COSMETIC_IMAGE];

  const precio = convertirCentimosASoles(fila.precio_centimos);
  const precioRef = fila.precio_referencia_centimos
    ? convertirCentimosASoles(fila.precio_referencia_centimos)
    : undefined;

  return {
    id: Number(fila.id),
    slug: String(fila.slug || ""),
    brand: String(fila.marca || ""),
    name: String(fila.nombre || ""),
    category: normalizarCategoriaCosmetico(fila.categoria),
    price: precio,
    oldPrice: precioRef && precioRef > precio ? precioRef : undefined,
    description: String(fila.descripcion || ""),
    characteristics: String(fila.caracteristicas || ""),
    image: galeriaFinal[0],
    gallery: galeriaFinal,
    label: normalizarEtiquetaCosmetico(fila.etiqueta_destacada),
    featured: Boolean(fila.es_destacado),
    active: fila.estado === "publicado",
    createdAt: fila.created_at ? String(fila.created_at) : undefined,
  };
}

/**
 * Obtiene los cosméticos publicados para la tienda pública y API /api/cosmetics.
 */
export async function obtenerCosmeticosTienda(
  db?: D1Database,
): Promise<Cosmetic[]> {
  if (!db) return [];

  try {
    const { results: filas } = await db
      .prepare(
        `SELECT c.id, m.nombre AS marca, c.nombre, c.slug, c.categoria,
                c.precio_centimos, c.precio_referencia_centimos, c.descripcion,
                c.caracteristicas, c.etiqueta_destacada, c.estado,
                c.es_destacado, c.created_at
         FROM cosmeticos c
         JOIN marcas m ON c.marca_id = m.id
         WHERE c.estado = 'publicado'
         ORDER BY c.id DESC`,
      )
      .all<any>();

    if (!filas || filas.length === 0) return [];

    const { results: imgs } = await db
      .prepare(
        `SELECT cosmetico_id, clave_archivo
         FROM imagenes_cosmetico
         ORDER BY es_principal DESC, orden ASC, id ASC`,
      )
      .all<{ cosmetico_id: number; clave_archivo: string }>();

    const imagenesPorCosmetico = new Map<number, string[]>();
    for (const img of imgs || []) {
      const lista = imagenesPorCosmetico.get(img.cosmetico_id) || [];
      lista.push(img.clave_archivo);
      imagenesPorCosmetico.set(img.cosmetico_id, lista);
    }

    return filas.map((fila) =>
      mapearFilaACosmetico(fila, imagenesPorCosmetico.get(fila.id) || []),
    );
  } catch (error) {
    console.warn("obtenerCosmeticosTienda fallback []:", error);
    return [];
  }
}

/**
 * Obtiene el detalle público de un cosmético publicado a partir de su slug.
 */
export async function obtenerDetalleCosmeticoTienda(
  slug: string,
  db?: D1Database,
): Promise<Cosmetic | null> {
  if (!db || !slug) return null;

  try {
    const fila = await db
      .prepare(
        `SELECT c.id, m.nombre AS marca, c.nombre, c.slug, c.categoria,
                c.precio_centimos, c.precio_referencia_centimos, c.descripcion,
                c.caracteristicas, c.etiqueta_destacada, c.estado,
                c.es_destacado, c.created_at
         FROM cosmeticos c
         JOIN marcas m ON c.marca_id = m.id
         WHERE c.slug = ? AND c.estado = 'publicado'
         LIMIT 1`,
      )
      .bind(slug)
      .first<any>();

    if (!fila) return null;

    const { results: imgs } = await db
      .prepare(
        `SELECT clave_archivo
         FROM imagenes_cosmetico
         WHERE cosmetico_id = ?
         ORDER BY es_principal DESC, orden ASC, id ASC`,
      )
      .bind(fila.id)
      .all<{ clave_archivo: string }>();

    const imagenes = (imgs || []).map((i) => i.clave_archivo);
    return mapearFilaACosmetico(fila, imagenes);
  } catch (error) {
    console.warn("obtenerDetalleCosmeticoTienda error:", error);
    return null;
  }
}
