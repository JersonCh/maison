import type { APIRoute } from "astro";
import {
  obtenerCosmeticosParaAdmin,
  crearNuevoCosmeticoEnDb,
  actualizarCosmeticoEnDb,
  alternarEstadoActivoCosmetico,
  eliminarCosmeticoEnDb,
} from "@/lib/db";
import {
  jsonResponse,
  dbUnavailableResponse,
  obtenerMensajeError,
  extraerIdDesdeRequest,
} from "@/lib/apiHelpers";
import {
  COSMETIC_CATEGORIES,
  type DatosFormularioCosmetico,
} from "@/types/cosmetic";

export const prerender = false;

function validarDatosCosmetico(datos: DatosFormularioCosmetico): string | null {
  if (!datos.marca_id || Number(datos.marca_id) <= 0) {
    return "Debes seleccionar una marca o crear una nueva.";
  }

  if (!datos.nombre?.trim()) {
    return "El nombre del cosmético es obligatorio.";
  }

  if (
    !datos.categoria ||
    !(COSMETIC_CATEGORIES as readonly string[]).includes(datos.categoria)
  ) {
    return "Debes seleccionar un tipo de producto válido.";
  }

  const precio = Number(datos.precio || 0);
  if (!Number.isFinite(precio) || precio <= 0) {
    return "Debes ingresar un precio de venta válido mayor a 0.";
  }

  const precioRef = Number(datos.precio_referencia || 0);
  if (precioRef > 0 && precioRef <= precio) {
    return `El precio referencial debe ser mayor al precio normal (S/ ${precio}).`;
  }

  return null;
}

function normalizarFotosCosmetico(fotos?: unknown): string[] {
  const fotosValidas = Array.isArray(fotos)
    ? fotos.map((f) => (typeof f === "string" ? f.trim() : "")).filter(Boolean)
    : [];
  return fotosValidas.length > 0 ? fotosValidas : ["/assets/imagenxdefecto.svg"];
}

/**
 * GET /api/admin/cosmetics
 */
export const GET: APIRoute = async ({ locals }) => {
  try {
    const db = locals.runtime?.env?.DB;
    if (!db) return dbUnavailableResponse();

    const cosmeticos = await obtenerCosmeticosParaAdmin(db);
    return jsonResponse(cosmeticos, 200, { "Cache-Control": "no-store" });
  } catch (error) {
    console.error("Error al obtener cosméticos para admin:", error);
    return jsonResponse({ error: "Error al consultar los cosméticos" }, 500);
  }
};

/**
 * POST /api/admin/cosmetics
 */
export const POST: APIRoute = async ({ request, locals }) => {
  try {
    const db = locals.runtime?.env?.DB;
    if (!db) return dbUnavailableResponse();

    const datos: DatosFormularioCosmetico = await request.json();
    const errorValidacion = validarDatosCosmetico(datos);
    if (errorValidacion) {
      return jsonResponse({ error: errorValidacion }, 400);
    }

    datos.fotos = normalizarFotosCosmetico(datos.fotos);
    const nuevoId = await crearNuevoCosmeticoEnDb(db, datos);

    return jsonResponse(
      { ok: true, id: nuevoId, mensaje: "Cosmético creado exitosamente" },
      201,
    );
  } catch (error) {
    console.error("Error al crear cosmético en D1:", error);
    return jsonResponse(
      { error: obtenerMensajeError(error, "Error al registrar el cosmético") },
      500,
    );
  }
};

/**
 * PUT /api/admin/cosmetics
 */
export const PUT: APIRoute = async ({ request, locals }) => {
  try {
    const db = locals.runtime?.env?.DB;
    if (!db) return dbUnavailableResponse();

    const payload = await request.json();
    const id = Number(payload.id);

    if (!id || Number.isNaN(id)) {
      return jsonResponse(
        { error: "El ID del cosmético a actualizar es inválido." },
        400,
      );
    }

    const datos: DatosFormularioCosmetico = payload;
    const errorValidacion = validarDatosCosmetico(datos);
    if (errorValidacion) {
      return jsonResponse({ error: errorValidacion }, 400);
    }

    datos.fotos = normalizarFotosCosmetico(datos.fotos);
    await actualizarCosmeticoEnDb(db, id, datos);

    return jsonResponse(
      { ok: true, mensaje: "Cosmético actualizado exitosamente" },
      200,
    );
  } catch (error) {
    console.error("Error al actualizar cosmético en D1:", error);
    return jsonResponse(
      { error: obtenerMensajeError(error, "Error al actualizar el cosmético") },
      500,
    );
  }
};

/**
 * PATCH /api/admin/cosmetics
 */
export const PATCH: APIRoute = async ({ request, locals }) => {
  try {
    const db = locals.runtime?.env?.DB;
    if (!db) return dbUnavailableResponse();

    const { id, activo } = await request.json();
    if (!id) {
      return jsonResponse({ error: "El ID del cosmético es requerido." }, 400);
    }

    await alternarEstadoActivoCosmetico(db, Number(id), Boolean(activo));
    return jsonResponse(
      { ok: true, mensaje: "Estado actualizado correctamente" },
      200,
    );
  } catch (error) {
    console.error("Error al cambiar estado del cosmético:", error);
    return jsonResponse(
      { error: "Error al actualizar el estado del cosmético" },
      500,
    );
  }
};

/**
 * DELETE /api/admin/cosmetics
 */
export const DELETE: APIRoute = async ({ request, url, locals }) => {
  try {
    const db = locals.runtime?.env?.DB;
    if (!db) return dbUnavailableResponse();

    const id = await extraerIdDesdeRequest(request, url);
    if (!id) {
      return jsonResponse(
        { error: "ID de cosmético inválido para eliminación." },
        400,
      );
    }

    await eliminarCosmeticoEnDb(db, id);
    return jsonResponse(
      { ok: true, mensaje: "Cosmético eliminado del catálogo correctamente." },
      200,
    );
  } catch (error) {
    console.error("Error al eliminar cosmético:", error);
    return jsonResponse({ error: "Error al procesar la eliminación" }, 500);
  }
};
