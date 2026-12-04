import type { APIRoute } from "astro";
import {
  obtenerCosmeticosParaAdmin,
  crearNuevoCosmeticoEnDb,
  actualizarCosmeticoEnDb,
  alternarEstadoActivoCosmetico,
  eliminarCosmeticoEnDb,
} from "@/lib/db";
import {
  COSMETIC_CATEGORIES,
  type DatosFormularioCosmetico,
} from "@/types/cosmetic";

export const prerender = false;

function validarDatosCosmetico(datos: DatosFormularioCosmetico): string | null {
  if (!datos.marca_id || Number(datos.marca_id) <= 0) {
    return "Debes seleccionar una marca o crear una nueva.";
  }

  if (!datos.nombre || !datos.nombre.trim()) {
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
    if (!db) {
      return new Response(
        JSON.stringify({ error: "Servicio de datos no disponible" }),
        { status: 500, headers: { "Content-Type": "application/json" } },
      );
    }

    const cosmeticos = await obtenerCosmeticosParaAdmin(db);
    return new Response(JSON.stringify(cosmeticos), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("Error al obtener cosméticos para admin:", error);
    return new Response(
      JSON.stringify({ error: "Error al consultar los cosméticos" }),
      { status: 500, headers: { "Content-Type": "application/json" } },
    );
  }
};

/**
 * POST /api/admin/cosmetics
 */
export const POST: APIRoute = async ({ request, locals }) => {
  try {
    const db = locals.runtime?.env?.DB;
    if (!db) {
      return new Response(
        JSON.stringify({ error: "Servicio de datos no disponible" }),
        { status: 500, headers: { "Content-Type": "application/json" } },
      );
    }

    const datos: DatosFormularioCosmetico = await request.json();
    const errorValidacion = validarDatosCosmetico(datos);
    if (errorValidacion) {
      return new Response(JSON.stringify({ error: errorValidacion }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    datos.fotos = normalizarFotosCosmetico(datos.fotos);
    const nuevoId = await crearNuevoCosmeticoEnDb(db, datos);

    return new Response(
      JSON.stringify({
        ok: true,
        id: nuevoId,
        mensaje: "Cosmético creado exitosamente",
      }),
      { status: 201, headers: { "Content-Type": "application/json" } },
    );
  } catch (error: any) {
    console.error("Error al crear cosmético en D1:", error);
    return new Response(
      JSON.stringify({ error: error?.message || "Error al registrar el cosmético" }),
      { status: 500, headers: { "Content-Type": "application/json" } },
    );
  }
};

/**
 * PUT /api/admin/cosmetics
 */
export const PUT: APIRoute = async ({ request, locals }) => {
  try {
    const db = locals.runtime?.env?.DB;
    if (!db) {
      return new Response(
        JSON.stringify({ error: "Servicio de datos no disponible" }),
        { status: 500, headers: { "Content-Type": "application/json" } },
      );
    }

    const payload = await request.json();
    const id = Number(payload.id);

    if (!id || Number.isNaN(id)) {
      return new Response(
        JSON.stringify({ error: "El ID del cosmético a actualizar es inválido." }),
        { status: 400, headers: { "Content-Type": "application/json" } },
      );
    }

    const datos: DatosFormularioCosmetico = payload;
    const errorValidacion = validarDatosCosmetico(datos);
    if (errorValidacion) {
      return new Response(JSON.stringify({ error: errorValidacion }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    datos.fotos = normalizarFotosCosmetico(datos.fotos);
    await actualizarCosmeticoEnDb(db, id, datos);

    return new Response(
      JSON.stringify({
        ok: true,
        mensaje: "Cosmético actualizado exitosamente",
      }),
      { status: 200, headers: { "Content-Type": "application/json" } },
    );
  } catch (error: any) {
    console.error("Error al actualizar cosmético en D1:", error);
    return new Response(
      JSON.stringify({ error: error?.message || "Error al actualizar el cosmético" }),
      { status: 500, headers: { "Content-Type": "application/json" } },
    );
  }
};

/**
 * PATCH /api/admin/cosmetics
 */
export const PATCH: APIRoute = async ({ request, locals }) => {
  try {
    const db = locals.runtime?.env?.DB;
    if (!db) {
      return new Response(
        JSON.stringify({ error: "Servicio de datos no disponible" }),
        { status: 500, headers: { "Content-Type": "application/json" } },
      );
    }

    const { id, activo } = await request.json();
    if (!id) {
      return new Response(
        JSON.stringify({ error: "El ID del cosmético es requerido." }),
        { status: 400, headers: { "Content-Type": "application/json" } },
      );
    }

    await alternarEstadoActivoCosmetico(db, Number(id), Boolean(activo));

    return new Response(
      JSON.stringify({ ok: true, mensaje: "Estado actualizado correctamente" }),
      { status: 200, headers: { "Content-Type": "application/json" } },
    );
  } catch (error) {
    console.error("Error al cambiar estado del cosmético:", error);
    return new Response(
      JSON.stringify({ error: "Error al actualizar el estado del cosmético" }),
      { status: 500, headers: { "Content-Type": "application/json" } },
    );
  }
};

/**
 * DELETE /api/admin/cosmetics
 */
export const DELETE: APIRoute = async ({ request, url, locals }) => {
  try {
    const db = locals.runtime?.env?.DB;
    if (!db) {
      return new Response(
        JSON.stringify({ error: "Servicio de datos no disponible" }),
        { status: 500, headers: { "Content-Type": "application/json" } },
      );
    }

    let id: number | null = null;
    const urlId = url.searchParams.get("id");
    if (urlId) {
      id = Number(urlId);
    } else {
      const cuerpo = await request.json().catch(() => ({}));
      id = Number(cuerpo?.id);
    }

    if (!id || Number.isNaN(id)) {
      return new Response(
        JSON.stringify({ error: "ID de cosmético inválido para eliminación." }),
        { status: 400, headers: { "Content-Type": "application/json" } },
      );
    }

    await eliminarCosmeticoEnDb(db, id);

    return new Response(
      JSON.stringify({
        ok: true,
        mensaje: "Cosmético eliminado del catálogo correctamente.",
      }),
      { status: 200, headers: { "Content-Type": "application/json" } },
    );
  } catch (error) {
    console.error("Error al eliminar cosmético:", error);
    return new Response(
      JSON.stringify({ error: "Error al procesar la eliminación" }),
      { status: 500, headers: { "Content-Type": "application/json" } },
    );
  }
};
