import type { APIRoute } from "astro";
import { obtenerCosmeticosTienda } from "@/lib/db";

export const prerender = false;

/**
 * GET /api/cosmetics
 * Retorna la selección pública de cosméticos desde Cloudflare D1.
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

    const cosmeticos = await obtenerCosmeticosTienda(db);

    return new Response(JSON.stringify(cosmeticos), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return new Response(
      JSON.stringify({ error: "Error al consultar los cosméticos" }),
      { status: 500, headers: { "Content-Type": "application/json" } },
    );
  }
};
