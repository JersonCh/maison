import {
  COSMETIC_CATEGORIES,
  type CosmeticAdminItem,
  type CosmeticCategory,
  type CosmeticLabel,
  type DatosFormularioCosmetico,
} from "@/types/cosmetic";
import { normalizarTextoParaSlug } from "./utils";

function normalizarCategoria(valor?: string | null): CosmeticCategory {
  if (valor && (COSMETIC_CATEGORIES as readonly string[]).includes(valor)) {
    return valor as CosmeticCategory;
  }
  return "Rostro";
}

function normalizarEtiqueta(valor?: string | null): CosmeticLabel {
  if (
    valor === "nuevo" ||
    valor === "mas_vendido" ||
    valor === "edicion_limitada"
  ) {
    return valor;
  }
  return "ninguna";
}

async function obtenerMarcaPorId(
  db: D1Database,
  marcaId: number,
): Promise<{ id: number; nombre: string }> {
  const fila = await db
    .prepare("SELECT id, nombre FROM marcas WHERE id = ? LIMIT 1")
    .bind(marcaId)
    .first<{ id: number; nombre: string }>();

  if (!fila) {
    throw new Error("La marca seleccionada no existe en la base de datos.");
  }
  return fila;
}

async function generarSlugUnicoCosmetico(
  db: D1Database,
  marca: string,
  nombre: string,
  slugManual?: string,
  excludeId?: number,
): Promise<string> {
  const baseRaw = slugManual?.trim() ? slugManual : `${marca}-${nombre}`;
  const slugBase = normalizarTextoParaSlug(baseRaw) || `cosmetico-${Date.now()}`;

  let candidato = slugBase;
  let contador = 2;

  while (true) {
    const query = excludeId
      ? "SELECT id FROM cosmeticos WHERE slug = ? AND id != ? LIMIT 1"
      : "SELECT id FROM cosmeticos WHERE slug = ? LIMIT 1";
    const stmt = excludeId
      ? db.prepare(query).bind(candidato, excludeId)
      : db.prepare(query).bind(candidato);
    const existente = await stmt.first<{ id: number }>();

    if (!existente) {
      return candidato;
    }
    candidato = `${slugBase}-${contador}`;
    contador += 1;
  }
}

async function reemplazarImagenesCosmetico(
  db: D1Database,
  cosmeticoId: number,
  fotos: string[],
  nombreCosmetico: string,
): Promise<void> {
  await db
    .prepare("DELETE FROM imagenes_cosmetico WHERE cosmetico_id = ?")
    .bind(cosmeticoId)
    .run();

  const listaLimpia = fotos.map((f) => f.trim()).filter(Boolean);

  if (listaLimpia.length === 0) {
    listaLimpia.push("/assets/imagenxdefecto.svg");
  }

  for (let idx = 0; idx < listaLimpia.length; idx++) {
    await db
      .prepare(
        `INSERT INTO imagenes_cosmetico (cosmetico_id, clave_archivo, texto_alternativo, orden, es_principal)
         VALUES (?, ?, ?, ?, ?)`,
      )
      .bind(
        cosmeticoId,
        listaLimpia[idx],
        nombreCosmetico,
        idx,
        idx === 0 ? 1 : 0,
      )
      .run();
  }
}

/**
 * Obtiene todos los cosméticos no archivados para el panel administrativo.
 */
export async function obtenerCosmeticosParaAdmin(
  db: D1Database,
): Promise<CosmeticAdminItem[]> {
  try {
    const { results: filas } = await db
      .prepare(
        `SELECT c.id, c.marca_id, m.nombre AS marca, c.nombre, c.slug, c.categoria,
                c.precio_centimos, c.precio_referencia_centimos, c.descripcion,
                c.caracteristicas, c.etiqueta_destacada, c.estado,
                c.es_destacado, c.created_at
         FROM cosmeticos c
         JOIN marcas m ON c.marca_id = m.id
         WHERE c.estado != 'archivado'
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

    return filas.map((fila) => {
      const precio = Number((Number(fila.precio_centimos || 0) / 100).toFixed(2));
      const precioRef =
        fila.precio_referencia_centimos !== null &&
        fila.precio_referencia_centimos !== undefined
          ? Number((Number(fila.precio_referencia_centimos) / 100).toFixed(2))
          : null;

      return {
        id: Number(fila.id),
        marca_id: Number(fila.marca_id),
        marca: String(fila.marca || ""),
        nombre: String(fila.nombre || ""),
        slug: String(fila.slug || ""),
        categoria: normalizarCategoria(fila.categoria),
        precio,
        precio_referencia: precioRef,
        descripcion: String(fila.descripcion || ""),
        caracteristicas: String(fila.caracteristicas || ""),
        etiqueta_destacada: normalizarEtiqueta(fila.etiqueta_destacada),
        activo: fila.estado === "publicado",
        es_destacado: Boolean(fila.es_destacado),
        imagenes: imagenesPorCosmetico.get(fila.id) || [],
        created_at: fila.created_at ? String(fila.created_at) : undefined,
      };
    });
  } catch (error) {
    console.warn("obtenerCosmeticosParaAdmin fallback []:", error);
    return [];
  }
}

/**
 * Crea un nuevo cosmético en Cloudflare D1 con marca normalizada e imágenes.
 */
export async function crearNuevoCosmeticoEnDb(
  db: D1Database,
  datos: DatosFormularioCosmetico,
): Promise<number> {
  const marca = await obtenerMarcaPorId(db, Number(datos.marca_id));
  const nombre = datos.nombre.trim();
  const categoria = normalizarCategoria(datos.categoria);
  const slugFinal = await generarSlugUnicoCosmetico(
    db,
    marca.nombre,
    nombre,
    datos.slug,
  );

  const precioCentimos = Math.round(Number(datos.precio || 0) * 100);
  const precioRefCentimos =
    datos.precio_referencia && Number(datos.precio_referencia) > 0
      ? Math.round(Number(datos.precio_referencia) * 100)
      : null;

  const estado = datos.activo ? "publicado" : "borrador";
  const publicadoEn = datos.activo ? new Date().toISOString() : null;

  const res = await db
    .prepare(
      `INSERT INTO cosmeticos (
        marca_id, nombre, slug, categoria, precio_centimos, precio_referencia_centimos,
        descripcion, caracteristicas, etiqueta_destacada, estado, es_destacado, publicado_en
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      marca.id,
      nombre,
      slugFinal,
      categoria,
      precioCentimos,
      precioRefCentimos,
      (datos.descripcion || "").trim(),
      (datos.caracteristicas || "").trim(),
      normalizarEtiqueta(datos.etiqueta_destacada),
      estado,
      datos.es_destacado ? 1 : 0,
      publicadoEn,
    )
    .run();

  const nuevoId = res.meta?.last_row_id;
  if (!nuevoId) {
    throw new Error("No se pudo obtener el ID del cosmético creado.");
  }

  await reemplazarImagenesCosmetico(
    db,
    Number(nuevoId),
    datos.fotos || [],
    nombre,
  );

  return Number(nuevoId);
}

/**
 * Actualiza un cosmético existente y su galería en Cloudflare D1.
 */
export async function actualizarCosmeticoEnDb(
  db: D1Database,
  id: number,
  datos: DatosFormularioCosmetico,
): Promise<void> {
  const marca = await obtenerMarcaPorId(db, Number(datos.marca_id));
  const nombre = datos.nombre.trim();
  const categoria = normalizarCategoria(datos.categoria);
  const slugFinal = await generarSlugUnicoCosmetico(
    db,
    marca.nombre,
    nombre,
    datos.slug,
    id,
  );

  const precioCentimos = Math.round(Number(datos.precio || 0) * 100);
  const precioRefCentimos =
    datos.precio_referencia && Number(datos.precio_referencia) > 0
      ? Math.round(Number(datos.precio_referencia) * 100)
      : null;

  const estado = datos.activo ? "publicado" : "borrador";
  const publicadoEn = datos.activo ? new Date().toISOString() : null;

  await db
    .prepare(
      `UPDATE cosmeticos SET
        marca_id = ?,
        nombre = ?,
        slug = ?,
        categoria = ?,
        precio_centimos = ?,
        precio_referencia_centimos = ?,
        descripcion = ?,
        caracteristicas = ?,
        etiqueta_destacada = ?,
        estado = ?,
        es_destacado = ?,
        publicado_en = COALESCE(publicado_en, ?)
      WHERE id = ?`,
    )
    .bind(
      marca.id,
      nombre,
      slugFinal,
      categoria,
      precioCentimos,
      precioRefCentimos,
      (datos.descripcion || "").trim(),
      (datos.caracteristicas || "").trim(),
      normalizarEtiqueta(datos.etiqueta_destacada),
      estado,
      datos.es_destacado ? 1 : 0,
      publicadoEn,
      id,
    )
    .run();

  if (datos.fotos !== undefined) {
    await reemplazarImagenesCosmetico(db, id, datos.fotos, nombre);
  }
}

/**
 * Alterna rápidamente entre estado publicado y borrador para un cosmético.
 */
export async function alternarEstadoActivoCosmetico(
  db: D1Database,
  id: number,
  activo: boolean,
): Promise<void> {
  const estado = activo ? "publicado" : "borrador";
  const publicadoEn = activo ? new Date().toISOString() : null;
  await db
    .prepare(
      `UPDATE cosmeticos
       SET estado = ?, publicado_en = COALESCE(publicado_en, ?)
       WHERE id = ?`,
    )
    .bind(estado, publicadoEn, id)
    .run();
}

/**
 * Elimina un cosmético de Cloudflare D1 (sus imágenes se eliminan por cascada).
 */
export async function eliminarCosmeticoEnDb(
  db: D1Database,
  id: number,
): Promise<void> {
  await db.prepare("DELETE FROM cosmeticos WHERE id = ?").bind(id).run();
}
