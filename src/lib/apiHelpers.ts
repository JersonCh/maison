export function jsonResponse(
  data: unknown,
  status = 200,
  extraHeaders: Record<string, string> = {},
): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      ...extraHeaders,
    },
  });
}

export function dbUnavailableResponse(): Response {
  return jsonResponse({ error: "Servicio de datos no disponible" }, 500);
}

export function obtenerMensajeError(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }
  return fallback;
}

export async function extraerIdDesdeRequest(
  request: Request,
  url: URL,
): Promise<number | null> {
  const urlId = url.searchParams.get("id");
  if (urlId) {
    const parsed = Number(urlId);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  }

  const cuerpo = (await request.json().catch(() => ({}))) as { id?: unknown };
  const parsed = Number(cuerpo?.id);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}
