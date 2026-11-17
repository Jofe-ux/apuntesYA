import "server-only";
import { SignJWT, jwtVerify } from "jose";
import { signingKey } from "./session";

// Tokens firmados de un solo propósito (verificar correo, restablecer clave, darse de baja).
// `aud` = propósito: un token de un tipo NO sirve para otro, ni como cookie de sesión.
export type TokenPurpose = "verify" | "reset";

export async function signToken(purpose: TokenPurpose, data: Record<string, string>, expiresIn: string) {
  return new SignJWT(data)
    .setProtectedHeader({ alg: "HS256" })
    .setAudience(purpose)
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(signingKey());
}

export async function verifyToken(purpose: TokenPurpose, token: string): Promise<Record<string, string> | null> {
  try {
    const { payload } = await jwtVerify(token, signingKey(), { audience: purpose, algorithms: ["HS256"] });
    return payload as Record<string, string>;
  } catch {
    return null;
  }
}
