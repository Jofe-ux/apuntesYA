import "server-only";
import bcrypt from "bcryptjs";
import { db } from "./db";

/**
 * Crea el administrador inicial automáticamente al arrancar el sistema (despliegue).
 * - Solo actúa si todavía no existe ningún administrador; nunca toca uno existente.
 * - Datos desde variables de entorno: ADMIN_USERNAME (por defecto "admin"), ADMIN_EMAIL y ADMIN_PASSWORD.
 * - En producción exige ADMIN_PASSWORD (no inventa una clave débil); en desarrollo usa "Admin12345".
 */
export async function ensureAdmin() {
  try {
    if ((await db.user.count({ where: { role: "ADMIN" } })) > 0) return;

    const prod = process.env.NODE_ENV === "production";
    const password = process.env.ADMIN_PASSWORD ?? (prod ? "" : "Admin12345");
    if (password.length < 8) {
      console.warn("[bootstrap] No hay administrador y falta ADMIN_PASSWORD (mínimo 8 caracteres) en las variables de entorno.");
      return;
    }
    const username = (process.env.ADMIN_USERNAME ?? "admin").trim().toLowerCase();
    const email = (process.env.ADMIN_EMAIL ?? "admin@apuntesya.local").trim().toLowerCase();

    await db.user.create({
      data: {
        username,
        email,
        password: await bcrypt.hash(password, 12),
        role: "ADMIN",
        emailVerifiedAt: new Date(),
        termsAcceptedAt: new Date(),
      },
    });
    console.log(`[bootstrap] Administrador "${username}" creado automáticamente.`);
  } catch (e) {
    // Normalmente: la base de datos aún no tiene las tablas (falta migrar). No debe tumbar la web.
    console.error("[bootstrap] No se pudo crear el administrador:", e instanceof Error ? e.message : e);
  }
}
