import type {
  MarcaItem,
  MarcaAdminItem,
  FamiliaOlfativaItem,
} from "@/types/database";
import type { CommercialType } from "@/types/product";
import { normalizarTextoParaSlug, normalizarTipoComercial } from "./utils";

/**
 * Obtiene la lista completa de marcas activas ordenadas alfabéticamente.
 * Por defecto filtra solo casas de perfumería (`en_perfumes = 1`).
 * Con `{ soloPerfumes: false }` devuelve todas las marcas activas (compartidas + cosméticos).
 */
export async function obtenerMarcasDisponibles(
  db: D1Database,
  opciones?: { soloPerfumes?: boolean },
): Promise<MarcaItem[]> {
  const soloPerfumes = opciones?.soloPerfumes ?? true;
  const queryBase =
    "SELECT id, nombre, slug, tipo_comercial, pais_origen FROM marcas WHERE activo = 1";
  const queryConFiltro = soloPerfumes
    ? `${queryBase} AND COALESCE(en_perfumes, 1) = 1 ORDER BY nombre ASC`
    : `${queryBase} ORDER BY nombre ASC`;

  let results: any[] = [];
  try {
    ({ results } = await db.prepare(queryConFiltro).all<any>());
  } catch (err: any) {
    const msg = String(err?.message || err || "");
    if (msg.includes("no such column") && msg.includes("en_perfumes")) {
      ({ results } = await db
        .prepare(`${queryBase} ORDER BY nombre ASC`)
        .all<any>());
    } else {
      throw err;
    }
  }

  return results.map((r) => ({
    id: r.id,
    nombre: r.nombre,
    slug: r.slug,
    pais_origen: r.pais_origen?.trim() ? r.pais_origen.trim() : null,
    tipo_comercial: normalizarTipoComercial(r.tipo_comercial),
  }));
}

/**
 * Obtiene la lista completa de marcas (perfumería y exclusivas de cosméticos)
 * con el total de perfumes y cosméticos asociados para administración.
 */
export async function obtenerMarcasAdmin(
  db: D1Database,
): Promise<MarcaAdminItem[]> {
  let results: any[] = [];
  try {
    ({ results } = await db
      .prepare(
        `SELECT 
          m.id, 
          m.nombre, 
          m.slug, 
          m.pais_origen, 
          m.tipo_comercial,
          COALESCE(m.en_perfumes, 1) AS en_perfumes,
          m.activo, 
          m.created_at,
          m.updated_at,
          COUNT(DISTINCT p.id) AS total_productos,
          COUNT(DISTINCT c.id) AS total_cosmeticos
        FROM marcas m
        LEFT JOIN productos p ON p.marca_id = m.id
        LEFT JOIN cosmeticos c ON c.marca_id = m.id
        GROUP BY m.id
        ORDER BY m.nombre ASC`,
      )
      .all<any>());
  } catch (err: any) {
    const msg = String(err?.message || err || "");
    if (msg.includes("no such table") || msg.includes("no such column")) {
      ({ results } = await db
        .prepare(
          `SELECT 
            m.id, 
            m.nombre, 
            m.slug, 
            m.pais_origen, 
            m.tipo_comercial, 
            m.activo, 
            m.created_at,
            m.updated_at,
            COUNT(p.id) AS total_productos
          FROM marcas m
          LEFT JOIN productos p ON p.marca_id = m.id
          GROUP BY m.id
          ORDER BY m.nombre ASC`,
        )
        .all<any>());
    } else {
      throw err;
    }
  }

  return results.map((r) => ({
    id: r.id,
    nombre: r.nombre,
    slug: r.slug,
    pais_origen: r.pais_origen?.trim() ? r.pais_origen.trim() : null,
    tipo_comercial: normalizarTipoComercial(r.tipo_comercial),
    en_perfumes: r.en_perfumes === undefined ? true : Boolean(r.en_perfumes),
    activo: Boolean(r.activo),
    total_productos: Number(r.total_productos) || 0,
    total_cosmeticos: Number(r.total_cosmeticos) || 0,
    created_at: r.created_at,
    updated_at: r.updated_at,
  }));
}

async function insertarMarcaConRespaldoPais(
  db: D1Database,
  nombre: string,
  slug: string,
  tipoComercial: CommercialType,
  paisOrigen: string | null,
  enPerfumes = 1,
): Promise<void> {
  try {
    await db
      .prepare(
        "INSERT INTO marcas (nombre, slug, tipo_comercial, pais_origen, en_perfumes, activo) VALUES (?, ?, ?, ?, ?, 1)",
      )
      .bind(nombre, slug, tipoComercial, paisOrigen, enPerfumes)
      .run();
  } catch (err: any) {
    const msg = String(err?.message || err || "");
    if (msg.includes("no such column") && msg.includes("en_perfumes")) {
      try {
        await db
          .prepare(
            "INSERT INTO marcas (nombre, slug, tipo_comercial, pais_origen, activo) VALUES (?, ?, ?, ?, 1)",
          )
          .bind(nombre, slug, tipoComercial, paisOrigen)
          .run();
        return;
      } catch (innerErr: any) {
        const innerMsg = String(innerErr?.message || innerErr || "");
        if (paisOrigen === null && innerMsg.includes("NOT NULL") && innerMsg.includes("pais_origen")) {
          await db
            .prepare(
              "INSERT INTO marcas (nombre, slug, tipo_comercial, pais_origen, activo) VALUES (?, ?, ?, '', 1)",
            )
            .bind(nombre, slug, tipoComercial)
            .run();
          return;
        }
        throw innerErr;
      }
    }
    if (paisOrigen === null && msg.includes("NOT NULL") && msg.includes("pais_origen")) {
      await db
        .prepare(
          "INSERT INTO marcas (nombre, slug, tipo_comercial, pais_origen, en_perfumes, activo) VALUES (?, ?, ?, '', ?, 1)",
        )
        .bind(nombre, slug, tipoComercial, enPerfumes)
        .run();
      return;
    }
    throw err;
  }
}

async function actualizarMarcaConRespaldoPais(
  db: D1Database,
  id: number,
  nombre: string,
  slug: string,
  tipoComercial: CommercialType,
  paisOrigen: string | null,
  activo: number,
  enPerfumes?: number,
): Promise<void> {
  const tieneEnPerfumes = enPerfumes === 0 || enPerfumes === 1;

  try {
    if (tieneEnPerfumes) {
      await db
        .prepare(
          "UPDATE marcas SET nombre = ?, slug = ?, tipo_comercial = ?, pais_origen = ?, en_perfumes = ?, activo = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
        )
        .bind(nombre, slug, tipoComercial, paisOrigen, enPerfumes, activo, id)
        .run();
    } else {
      await db
        .prepare(
          "UPDATE marcas SET nombre = ?, slug = ?, tipo_comercial = ?, pais_origen = ?, activo = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
        )
        .bind(nombre, slug, tipoComercial, paisOrigen, activo, id)
        .run();
    }
  } catch (err: any) {
    const msg = String(err?.message || err || "");
    if (tieneEnPerfumes && msg.includes("no such column") && msg.includes("en_perfumes")) {
      await actualizarMarcaConRespaldoPais(db, id, nombre, slug, tipoComercial, paisOrigen, activo);
      return;
    }
    if (paisOrigen === null && msg.includes("NOT NULL") && msg.includes("pais_origen")) {
      if (tieneEnPerfumes) {
        await db
          .prepare(
            "UPDATE marcas SET nombre = ?, slug = ?, tipo_comercial = ?, pais_origen = '', en_perfumes = ?, activo = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
          )
          .bind(nombre, slug, tipoComercial, enPerfumes, activo, id)
          .run();
      } else {
        await db
          .prepare(
            "UPDATE marcas SET nombre = ?, slug = ?, tipo_comercial = ?, pais_origen = '', activo = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
          )
          .bind(nombre, slug, tipoComercial, activo, id)
          .run();
      }
      return;
    }
    throw err;
  }
}

/**
 * Registra una nueva marca o casa en el catálogo (evitando duplicados por nombre o slug).
 */
export async function crearMarcaAdmin(
  db: D1Database,
  datos: {
    nombre: string;
    slug?: string;
    tipo_comercial: CommercialType;
    pais_origen?: string;
    en_perfumes?: boolean;
  },
): Promise<number> {
  const nombreLimpio = datos.nombre.trim();
  if (!nombreLimpio) throw new Error("El nombre de la marca es obligatorio.");

  const slugBase = datos.slug?.trim() || nombreLimpio;
  const slug = normalizarTextoParaSlug(slugBase);
  const tipoComercial = normalizarTipoComercial(datos.tipo_comercial);
  const paisOrigen = datos.pais_origen?.trim() || null;
  const enPerfumes = datos.en_perfumes !== false ? 1 : 0;

  let existente: { id: number; nombre: string; en_perfumes?: number | null } | null = null;
  try {
    existente = await db
      .prepare("SELECT id, nombre, en_perfumes FROM marcas WHERE LOWER(nombre) = LOWER(?) OR slug = ? LIMIT 1")
      .bind(nombreLimpio, slug)
      .first<{ id: number; nombre: string; en_perfumes?: number | null }>();
  } catch {
    existente = await db
      .prepare("SELECT id, nombre FROM marcas WHERE LOWER(nombre) = LOWER(?) OR slug = ? LIMIT 1")
      .bind(nombreLimpio, slug)
      .first<{ id: number; nombre: string }>();
  }

  if (existente) {
    // Si existía solo para cosméticos y ahora se registra en perfumería, habilitarla también en perfumería
    if (enPerfumes === 1 && existente.en_perfumes === 0) {
      await db
        .prepare(
          "UPDATE marcas SET en_perfumes = 1, tipo_comercial = ?, pais_origen = COALESCE(?, pais_origen), activo = 1, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
        )
        .bind(tipoComercial, paisOrigen, existente.id)
        .run();
      return existente.id;
    }
    throw new Error(
      `Ya existe la marca "${existente.nombre}" en el catálogo. Selecciónala directamente de la lista.`,
    );
  }

  await insertarMarcaConRespaldoPais(
    db,
    nombreLimpio,
    slug,
    tipoComercial,
    paisOrigen,
    enPerfumes,
  );

  const nueva = await db
    .prepare("SELECT last_insert_rowid() AS id")
    .first<{ id: number }>();

  return nueva?.id || 0;
}

/**
 * Actualiza los datos de una casa de perfumería existente.
 * Si cambia su línea comercial, sincroniza las categorías secundarias de sus fragancias.
 */
export async function actualizarMarcaAdmin(
  db: D1Database,
  id: number,
  datos: {
    nombre: string;
    slug?: string;
    tipo_comercial: CommercialType;
    pais_origen?: string;
    activo?: boolean;
    en_perfumes?: boolean;
  },
): Promise<void> {
  const nombreLimpio = datos.nombre.trim();
  if (!nombreLimpio) throw new Error("El nombre de la marca es obligatorio.");

  const slugBase = datos.slug?.trim() || nombreLimpio;
  const slug = normalizarTextoParaSlug(slugBase);
  const tipoComercial = normalizarTipoComercial(datos.tipo_comercial);
  const paisOrigen = datos.pais_origen?.trim() || null;
  const activo = datos.activo === false ? 0 : 1;
  let enPerfumes: number | undefined;
  if (datos.en_perfumes !== undefined) {
    enPerfumes = datos.en_perfumes ? 1 : 0;
  }

  if (enPerfumes === 0) {
    const conteoPerfumes = await db
      .prepare("SELECT COUNT(*) AS total FROM productos WHERE marca_id = ?")
      .bind(id)
      .first<{ total: number }>();
    if ((conteoPerfumes?.total || 0) > 0) {
      throw new Error(
        `No puedes marcar "${nombreLimpio}" como exclusiva de cosméticos porque tiene ${conteoPerfumes?.total} perfume(s) asociados.`,
      );
    }
  }

  const colision = await db
    .prepare("SELECT id, nombre FROM marcas WHERE (LOWER(nombre) = LOWER(?) OR slug = ?) AND id != ? LIMIT 1")
    .bind(nombreLimpio, slug, id)
    .first<{ id: number; nombre: string }>();

  if (colision) {
    throw new Error(`Ya existe otra marca registrada con el nombre "${colision.nombre}".`);
  }

  const previa = await db
    .prepare("SELECT tipo_comercial FROM marcas WHERE id = ?")
    .bind(id)
    .first<{ tipo_comercial: string }>();

  await actualizarMarcaConRespaldoPais(
    db,
    id,
    nombreLimpio,
    slug,
    tipoComercial,
    paisOrigen,
    activo,
    enPerfumes,
  );

  // Sincronizar categorías en lote si cambió la línea comercial
  if (previa && previa.tipo_comercial !== tipoComercial) {
    try {
      await db.batch([
        db.prepare(
          `DELETE FROM producto_categorias 
           WHERE producto_id IN (SELECT id FROM productos WHERE marca_id = ?)
             AND categoria_id IN (SELECT id FROM categorias WHERE slug IN ('disenador', 'arabe', 'nicho'))`
        ).bind(id),
        db.prepare(
          `INSERT OR IGNORE INTO producto_categorias (producto_id, categoria_id)
           SELECT p.id, c.id
           FROM productos p
           JOIN categorias c ON c.slug = ?
           WHERE p.marca_id = ?`
        ).bind(tipoComercial, id),
      ]);
    } catch (e) {
      console.warn("Aviso al sincronizar categorías:", e);
    }
  }
}

/**
 * Elimina una casa de perfumería. Si tiene perfumes asociados,
 * permite reasignarlos a otra marca destino para no dejar registros huérfanos.
 */
export async function eliminarMarcaAdmin(
  db: D1Database,
  id: number,
  reasignarAMarcaId?: number,
): Promise<{ totalReasignados: number }> {
  const conteoPerfumes = await db
    .prepare("SELECT COUNT(*) AS total FROM productos WHERE marca_id = ?")
    .bind(id)
    .first<{ total: number }>();

  let totalCosmeticos = 0;
  try {
    const conteoCosmeticos = await db
      .prepare("SELECT COUNT(*) AS total FROM cosmeticos WHERE marca_id = ?")
      .bind(id)
      .first<{ total: number }>();
    totalCosmeticos = conteoCosmeticos?.total || 0;
  } catch {
    totalCosmeticos = 0;
  }

  const totalProductos = (conteoPerfumes?.total || 0) + totalCosmeticos;

  if (totalProductos > 0) {
    if (!reasignarAMarcaId) {
      throw new Error(
        `Esta marca tiene ${totalProductos} ${
          totalProductos === 1 ? "producto asociado" : "productos asociados"
        } (entre perfumes y cosméticos). Selecciona otra marca para reasignarlos antes de eliminarla.`,
      );
    }

    if (reasignarAMarcaId === id) {
      throw new Error("No puedes reasignar los productos a la misma marca que vas a retirar.");
    }

    const destino = await db
      .prepare("SELECT id, nombre, tipo_comercial FROM marcas WHERE id = ?")
      .bind(reasignarAMarcaId)
      .first<{ id: number; nombre: string; tipo_comercial: string }>();

    if (!destino) {
      throw new Error("La marca de destino seleccionada no existe en el catálogo.");
    }

    const lote: ReturnType<D1Database["prepare"]>[] = [
      db.prepare("UPDATE productos SET marca_id = ? WHERE marca_id = ?").bind(destino.id, id),
      db.prepare(
        `DELETE FROM producto_categorias 
         WHERE producto_id IN (SELECT id FROM productos WHERE marca_id = ?)
           AND categoria_id IN (SELECT id FROM categorias WHERE slug IN ('disenador', 'arabe', 'nicho'))`,
      ).bind(destino.id),
      db.prepare(
        `INSERT OR IGNORE INTO producto_categorias (producto_id, categoria_id)
         SELECT p.id, c.id
         FROM productos p
         JOIN categorias c ON c.slug = ?
         WHERE p.marca_id = ?`,
      ).bind(destino.tipo_comercial, destino.id),
    ];

    if (totalCosmeticos > 0) {
      lote.push(
        db.prepare("UPDATE cosmeticos SET marca_id = ? WHERE marca_id = ?").bind(destino.id, id),
      );
    }

    lote.push(db.prepare("DELETE FROM marcas WHERE id = ?").bind(id));

    await db.batch(lote);

    return { totalReasignados: totalProductos };
  }

  await db.prepare("DELETE FROM marcas WHERE id = ?").bind(id).run();
  return { totalReasignados: 0 };
}

/**
 * Alterna el estado activo/en pausa de una casa de perfumería.
 */
export async function alternarEstadoMarcaAdmin(
  db: D1Database,
  id: number,
  activo: boolean,
): Promise<void> {
  await db
    .prepare("UPDATE marcas SET activo = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?")
    .bind(activo ? 1 : 0, id)
    .run();
}

/**
 * Obtiene la lista completa de familias olfativas registradas.
 */
export async function obtenerFamiliasOlfativasDisponibles(
  db: D1Database,
): Promise<FamiliaOlfativaItem[]> {
  const { results } = await db
    .prepare("SELECT id, nombre, slug FROM familias_olfativas ORDER BY nombre ASC")
    .all<FamiliaOlfativaItem>();
  return results;
}

/**
 * Garantiza que la marca exista en la base de datos.
 * Si el usuario escribió una nueva marca en el formulario, se crea y se retorna su ID generado.
 */
export async function asegurarMarca(
  db: D1Database,
  marcaId?: number,
  nuevaMarcaNombre?: string,
  tipoComercial?: string,
  paisOrigen?: string,
): Promise<number> {
  if (nuevaMarcaNombre && nuevaMarcaNombre.trim()) {
    const nombreLimpio = nuevaMarcaNombre.trim();
    const slug = normalizarTextoParaSlug(nombreLimpio);
    const tipoFinal = normalizarTipoComercial(tipoComercial);
    const paisFinal = paisOrigen?.trim() || null;

    // Verificar si ya existe por nombre o slug
    const existente = await db
      .prepare("SELECT id FROM marcas WHERE LOWER(nombre) = LOWER(?) OR slug = ? LIMIT 1")
      .bind(nombreLimpio, slug)
      .first<{ id: number }>();

    if (existente) {
      return existente.id;
    }

    // Crear la nueva marca con su clasificación y país
    await insertarMarcaConRespaldoPais(db, nombreLimpio, slug, tipoFinal, paisFinal);

    const nueva = await db
      .prepare("SELECT last_insert_rowid() AS id")
      .first<{ id: number }>();

    return nueva?.id || 1;
  }

  if (marcaId && !Number.isNaN(Number(marcaId))) {
    const idNum = Number(marcaId);
    const existente = await db
      .prepare("SELECT id FROM marcas WHERE id = ? LIMIT 1")
      .bind(idNum)
      .first<{ id: number }>();

    if (existente) {
      return existente.id;
    }
  }

  throw new Error("Debes seleccionar una casa de perfumería válida o registrar una nueva.");
}

/**
 * Garantiza que la familia olfativa exista o se cree dinámicamente si es nueva.
 */
export async function asegurarFamiliaOlfativa(
  db: D1Database,
  familiaId?: number | null,
  nuevaFamiliaNombre?: string,
): Promise<number | null> {
  if (nuevaFamiliaNombre && nuevaFamiliaNombre.trim()) {
    const nombreLimpio = nuevaFamiliaNombre.trim();
    const slug = normalizarTextoParaSlug(nombreLimpio);

    const existente = await db
      .prepare("SELECT id FROM familias_olfativas WHERE LOWER(nombre) = LOWER(?) OR slug = ? LIMIT 1")
      .bind(nombreLimpio, slug)
      .first<{ id: number }>();

    if (existente) return existente.id;

    await db
      .prepare("INSERT INTO familias_olfativas (nombre, slug) VALUES (?, ?)")
      .bind(nombreLimpio, slug)
      .run();

    const nueva = await db
      .prepare("SELECT last_insert_rowid() AS id")
      .first<{ id: number }>();

    return nueva?.id || null;
  }

  if (familiaId && !Number.isNaN(Number(familiaId))) {
    const existe = await db
      .prepare("SELECT id FROM familias_olfativas WHERE id = ? LIMIT 1")
      .bind(Number(familiaId))
      .first<{ id: number }>();
    if (existe) return existe.id;
  }

  return null;
}

