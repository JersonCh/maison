import type { APIRoute } from "astro";
import { obtenerCosmeticosTienda } from "@/lib/db";
import { jsonResponse, dbUnavailableResponse } from "@/lib/apiHelpers";

export const prerender = false;

/**
 * GET /api/cosmetics
 * Retorna la selección pública de cosméticos desde Cloudflare D1.
 */
export const GET: APIRoute = async ({ locals }) => {
  try {
    const db = locals.runtime?.env?.DB;
    if (!db) return dbUnavailableResponse();

    const cosmeticos = await obtenerCosmeticosTienda(db);
    return jsonResponse(cosmeticos, 200, { "Cache-Control": "no-store" });
  } catch (error) {
    console.error("Error al consultar los cosméticos:", error);
    return jsonResponse({ error: "Error al consultar los cosméticos" }, 500);
  }
};
