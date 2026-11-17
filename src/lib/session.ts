import "server-only";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

const COOKIE = "apuntesya_session";
const WEAK = ["cambia-esto-por-un-texto-largo-y-aleatorio-de-32+caracteres", "secret", "changeme"];

export function signingKey() {
  const secret = process.env.SESSION_SECRET ?? "";
  // Un secreto débil permitiría falsificar sesiones (incluida la del admin)
  if (secret.length < 32 || (process.env.NODE_ENV === "production" && WEAK.includes(secret)))
    throw new Error("SESSION_SECRET debe tener 32+ caracteres y no ser el valor de ejemplo. Genera uno con: node -e \"console.log(require('crypto').randomBytes(48).toString('base64url'))\"");
  return new TextEncoder().encode(secret);
}

/** `version` es user.sessionVersion: al cambiar la clave sube y las sesiones antiguas dejan de valer. */
export async function createSession(userId: string, version: number) {
  const token = await new SignJWT({ userId, v: version })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(signingKey());
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function readSession(): Promise<{ userId: string; version: number } | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, signingKey(), { algorithms: ["HS256"] });
    // Los tokens de correo (verificar, restablecer, baja) llevan "aud": jamás valen como sesión
    if (typeof payload.userId !== "string" || payload.aud) return null;
    return { userId: payload.userId, version: typeof payload.v === "number" ? payload.v : -1 };
  } catch {
    return null;
  }
}

export async function destroySession() {
  (await cookies()).delete(COOKIE);
}
