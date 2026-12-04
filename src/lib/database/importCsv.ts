import { abreviarConcentracionSlug, type FilaCsvProcesada } from "@/lib/csvHelper";
import { TAMANOS_FRASCO_ESTANDAR } from "@/lib/frascos";
import { asegurarMarca } from "./brands";
import { generarSlugUnico } from "./productsAdmin";

export interface ResultadoImportacionCsv {
  creados: number;
  actualizados: number;
  omitidos: number;
  errores: string[];
}

type D1Statement = ReturnType<D1Database["prepare"]>;

function obtenerSlugCategoriaLinea(lineaComercial: string): string {
  if (lineaComercial === "arabe") return "arabes";
  if (lineaComercial === "nicho") return "nichos";
  return "disenador";
}

function construirSentenciasPostCreacion(
  db: D1Database,
  nuevoId: number,
  fila: FilaCsvProcesada,
): D1Statement[] {
  const statements: D1Statement[] = [];
  let predeterminadaAsignada = false;

  for (const { ml, field } of TAMANOS_FRASCO_ESTANDAR) {
    const precio = fila[field];
    if (precio && precio > 0) {
      const pCent = Math.round(precio * 100);
      const esPred = predeterminadaAsignada ? 0 : 1;
      predeterminadaAsignada = true;
      statements.push(
        db
          .prepare(
            `INSERT INTO variantes_producto (
              producto_id, sku, tamano_ml, precio_centimos, es_predeterminada, controla_stock, modalidad_disponibilidad, tipo_presentacion, activo
            ) VALUES (?, ?, ?, ?, ?, 0, 'venta_regular', 'frasco', 1)`,
          )
          .bind(nuevoId, `MDP-${nuevoId}-${ml}ML`, ml, pCent, esPred),
      );
    }
  }

  if (fila.tiene_decants) {
    const decants = [
      { ml: 3, precio: fila.precio_decant_3ml },
      { ml: 5, precio: fila.precio_decant_5ml },
      { ml: 10, precio: fila.precio_decant_10ml },
    ];
    for (const d of decants) {
      if (d.precio && d.precio > 0) {
        statements.push(
          db
            .prepare(
              `INSERT INTO variantes_producto (producto_id, sku, tamano_ml, precio_centimos, es_predeterminada, controla_stock, modalidad_disponibilidad, tipo_presentacion, activo)
               VALUES (?, ?, ?, ?, 0, 0, 'venta_regular', 'decant', 1)`,
            )
            .bind(
              nuevoId,
              `DEC-${nuevoId}-${d.ml}ML`,
              d.ml,
              Math.round(d.precio * 100),
            ),
        );
      }
    }
    statements.push(
      db
        .prepare(
          `INSERT OR IGNORE INTO producto_categorias (producto_id, categoria_id)
           SELECT ?, id FROM categorias WHERE slug = 'decants'`,
        )
        .bind(nuevoId),
    );
  }

  const slugCategoria = obtenerSlugCategoriaLinea(fila.linea_comercial);
  statements.push(
    db
      .prepare(
        `INSERT OR IGNORE INTO producto_categorias (producto_id, categoria_id)
         SELECT ?, id FROM categorias WHERE slug = ?`,
      )
      .bind(nuevoId, slugCategoria),
    db
      .prepare(
        `INSERT INTO imagenes_producto (producto_id, clave_archivo, texto_alternativo, orden, es_principal)
         VALUES (?, ?, ?, 0, 1)`,
      )
      .bind(
        nuevoId,
        "/assets/imagenxdefecto.svg",
        `${fila.marca} ${fila.nombre} - Foto inicial`,
      ),
  );

  return statements;
}

async function actualizarOCrearVarianteDesdeCsv(
  db: D1Database,
  id: number,
  tamano: number,
  precio: number | null | undefined,
  tipoPresentacion: "frasco" | "decant",
): Promise<void> {
  if (!precio || precio <= 0) return;
  const pCent = Math.round(precio * 100);

  const updateQuery =
    tipoPresentacion === "frasco"
      ? `UPDATE variantes_producto
         SET precio_centimos = ?, tipo_presentacion = 'frasco', activo = 1, updated_at = CURRENT_TIMESTAMP
         WHERE producto_id = ? AND tamano_ml = ? AND tipo_presentacion = 'frasco'`
      : `UPDATE variantes_producto
         SET precio_centimos = ?, tipo_presentacion = 'decant', activo = 1, updated_at = CURRENT_TIMESTAMP
         WHERE producto_id = ? AND tamano_ml = ?`;

  const res = await db.prepare(updateQuery).bind(pCent, id, tamano).run();

  if (res.meta.changes === 0) {
    const skuPrefix = tipoPresentacion === "decant" ? "DEC" : "MDP";
    await db
      .prepare(
        `INSERT INTO variantes_producto (
          producto_id, sku, tamano_ml, precio_centimos,
          es_predeterminada, controla_stock, modalidad_disponibilidad, tipo_presentacion, activo
        ) VALUES (?, ?, ?, ?, 0, 0, 'venta_regular', ?, 1)`,
      )
      .bind(id, `${skuPrefix}-${id}-${tamano}ML`, tamano, pCent, tipoPresentacion)
      .run();
  }
}

async function actualizarProductoExistenteDesdeCsv(
  db: D1Database,
  id: number,
  fila: FilaCsvProcesada,
): Promise<void> {
  await Promise.all(
    TAMANOS_FRASCO_ESTANDAR.map(({ ml, field }) =>
      actualizarOCrearVarianteDesdeCsv(db, id, ml, fila[field], "frasco"),
    ),
  );

  if (fila.tiene_decants) {
    await Promise.all([
      actualizarOCrearVarianteDesdeCsv(db, id, 3, fila.precio_decant_3ml, "decant"),
      actualizarOCrearVarianteDesdeCsv(db, id, 5, fila.precio_decant_5ml, "decant"),
      actualizarOCrearVarianteDesdeCsv(db, id, 10, fila.precio_decant_10ml, "decant"),
    ]);

    try {
      await db
        .prepare("INSERT OR IGNORE INTO producto_categorias (producto_id, categoria_id) VALUES (?, ?)")
        .bind(id, 4)
        .run();
    } catch {
      // Ignorado de forma segura si la categoría decants ya está vinculada o no aplica ID 4.
    }
  }
}

async function resolverMarcaConCache(
  db: D1Database,
  cacheMarcas: Map<string, number>,
  fila: FilaCsvProcesada,
): Promise<number> {
  const clave = `${fila.marca.trim().toLowerCase()}|${fila.linea_comercial}`;
  const cachedId = cacheMarcas.get(clave);
  if (cachedId) return cachedId;

  const marcaIdFinal = await asegurarMarca(
    db,
    undefined,
    fila.marca,
    fila.linea_comercial,
  );
  cacheMarcas.set(clave, marcaIdFinal);
  return marcaIdFinal;
}

function formatearErrorImportacionFila(err: unknown): string {
  const mensajeRaw =
    err instanceof Error && err.message
      ? err.message
      : "Error al registrar la fragancia.";
  if (
    mensajeRaw.includes("D1_ERROR") ||
    mensajeRaw.includes("SQL") ||
    mensajeRaw.includes("parameter bindings") ||
    mensajeRaw.includes("SQLITE")
  ) {
    return "No se pudo registrar la información de la fragancia en el catálogo oficial.";
  }
  return mensajeRaw;
}

/**
 * Importa un lote de perfumes validados desde CSV directamente a Cloudflare D1.
 * Maneja resolución de marcas (con caché en lote), variantes regulares, decants (3ml/5ml/10ml)
 * e imagen insignia inicial mediante sentencias agrupadas en batch.
 */
export async function importarProductosCsvEnDb(
  db: D1Database,
  filas: FilaCsvProcesada[],
  modoDuplicados: "omitir" | "actualizar",
): Promise<ResultadoImportacionCsv> {
  let creados = 0;
  let actualizados = 0;
  let omitidos = 0;
  const errores: string[] = [];
  const cacheMarcas = new Map<string, number>();

  for (const fila of filas) {
    if (
      !fila.esValido ||
      (fila.duplicadoEnArchivo && !fila.idProductoExistente) ||
      (fila.idProductoExistente && modoDuplicados === "omitir")
    ) {
      omitidos++;
      continue;
    }

    let nuevoId: number | null = null;
    try {
      if (fila.idProductoExistente && modoDuplicados === "actualizar") {
        await actualizarProductoExistenteDesdeCsv(db, fila.idProductoExistente, fila);
        actualizados++;
        continue;
      }

      const marcaIdFinal = await resolverMarcaConCache(db, cacheMarcas, fila);
      const abrevConc = abreviarConcentracionSlug(fila.concentracion);
      const baseSlug = abrevConc
        ? `${fila.marca} ${fila.nombre} ${abrevConc}`
        : `${fila.marca} ${fila.nombre}`;
      const slugFinal = await generarSlugUnico(db, baseSlug);
      const esTester = fila.nombre.toLowerCase().includes("tester") ? 1 : 0;

      const insertRes = await db
        .prepare(
          `INSERT INTO productos (
            marca_id, nombre, slug, descripcion, genero, concentracion,
            ocasion_uso, estado, es_destacado, es_tester, etiqueta_destacada, publicado_en
          ) VALUES (?, ?, ?, ?, ?, ?, ?, 'borrador', 0, ?, 'ninguna', NULL)`,
        )
        .bind(
          marcaIdFinal,
          fila.nombre.trim(),
          slugFinal,
          `Fragancia ${fila.nombre} de ${fila.marca}. Concentración ${fila.concentracion}. Colección ${fila.linea_comercial}.`,
          fila.genero,
          fila.concentracion,
          fila.ocasion_uso,
          esTester,
        )
        .run();

      const insertedId = Number(insertRes.meta?.last_row_id || 0);
      if (insertedId > 0) {
        nuevoId = insertedId;
      } else {
        const prodFila = await db
          .prepare("SELECT last_insert_rowid() AS id")
          .first<{ id: number }>();
        if (!prodFila?.id) {
          throw new Error(`No se pudo obtener el identificador para "${fila.nombre}"`);
        }
        nuevoId = prodFila.id;
      }

      const postStatements = construirSentenciasPostCreacion(db, nuevoId, fila);
      await db.batch(postStatements);

      creados++;
    } catch (err: unknown) {
      if (nuevoId) {
        try {
          await db.batch([
            db.prepare("DELETE FROM variantes_producto WHERE producto_id = ?").bind(nuevoId),
            db.prepare("DELETE FROM producto_categorias WHERE producto_id = ?").bind(nuevoId),
            db.prepare("DELETE FROM imagenes_producto WHERE producto_id = ?").bind(nuevoId),
            db.prepare("DELETE FROM productos WHERE id = ?").bind(nuevoId),
          ]);
        } catch {
          // Limpieza mejor esfuerzo ante fallo de inserción parcial.
        }
      }
      console.error("Error al procesar fila:", fila.filaNumero, fila.nombre, err);
      errores.push(
        `Fila #${fila.filaNumero} (${fila.nombre}): ${formatearErrorImportacionFila(err)}`,
      );
    }
  }

  return { creados, actualizados, omitidos, errores };
}
