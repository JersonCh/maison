export interface AdminUserProfile {
  initials: string;
  name: string;
  subtitle: string;
}

const DEFAULT_ADMIN_PROFILE: AdminUserProfile = {
  initials: "AD",
  name: "Administrador",
  subtitle: "Maison des Parfums",
};

const FLAVIA_EMAIL_SHA256 =
  "34285151bf6c56e5e40ccea725c99e89ab9d149b87fba87a328be6a62690f47f";

async function sha256Hex(texto: string): Promise<string> {
  const buffer = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(texto),
  );
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function extraerInicialesCorreo(email: string): string {
  const localPart = email.split("@")[0] || "";
  const limpio = localPart.replace(/[^a-z0-9]/gi, "").toUpperCase();
  if (limpio.length >= 2) return limpio.slice(0, 2);
  if (limpio.length === 1) return `${limpio}A`;
  return "AD";
}

/**
 * Resuelve el perfil visible del usuario autenticado mediante el header
 * `Cf-Access-Authenticated-User-Email` inyectado por Cloudflare Access.
 */
export async function resolverPerfilAdmin(
  request: Request,
): Promise<AdminUserProfile> {
  const email =
    request.headers.get("Cf-Access-Authenticated-User-Email")?.trim() || "";
  if (!email) {
    return DEFAULT_ADMIN_PROFILE;
  }

  const emailNormalizado = email.toLowerCase();
  const hash = await sha256Hex(emailNormalizado);
  if (hash === FLAVIA_EMAIL_SHA256) {
    return {
      initials: "FL",
      name: "Flavia",
      subtitle: "Administradora",
    };
  }

  return {
    initials: extraerInicialesCorreo(emailNormalizado),
    name: "Administrador",
    subtitle: emailNormalizado,
  };
}
