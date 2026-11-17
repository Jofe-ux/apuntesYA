"use server";

import bcrypt from "bcryptjs";
import { z } from "zod";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { createSession, destroySession } from "@/lib/session";
import { checkPassword, RESERVED_USERNAMES } from "@/lib/password";
import { sendVerificationEmail } from "@/lib/account-mail";
import { getLegal } from "@/lib/legal";
import { HOUR, MINUTE, TOO_MANY, clearHits, clientIp, consume, isLimited, recordHit } from "@/lib/rate-limit";

// `values` devuelve lo que el usuario escribió: React 19 vacía los campos tras cada acción,
// así que el formulario los repone con defaultValue cuando hay un error.
export type FormState = { error?: string; ok?: string; values?: Record<string, string> } | undefined;

const registerSchema = z.object({
  username: z
    .string()
    .trim()
    .toLowerCase() // siempre en minúsculas: evita "Admin" vs "admin" y que el login falle por mayúsculas
    .min(3, "El usuario necesita al menos 3 caracteres")
    .max(24, "El usuario admite hasta 24 caracteres")
    .regex(/^[a-z0-9_.]+$/, "Solo letras minúsculas, números, punto y guion bajo"),
  email: z.string().trim().toLowerCase().email("Correo inválido").max(120),
  password: z.string(),
});

export async function register(_: FormState, fd: FormData): Promise<FormState> {
  const values = { username: String(fd.get("username") ?? ""), email: String(fd.get("email") ?? "") };
  if (!consume(`register:${await clientIp()}`, 5, HOUR)) return { error: TOO_MANY, values };

  // Sin aceptar los términos no se crea la cuenta (también se valida aquí: el navegador se puede saltar)
  if (fd.get("terms") !== "on") return { error: "Debes aceptar los Términos y la Política de Privacidad", values };
  const parsed = registerSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: parsed.error.issues[0].message, values };
  const { username, email, password } = parsed.data;

  if (RESERVED_USERNAMES.has(username)) return { error: "Ese nombre de usuario está reservado", values };
  const weak = checkPassword(password, { username, email });
  if (weak) return { error: weak, values };

  const exists = await db.user.findFirst({ where: { OR: [{ email }, { username }] } });
  if (exists) return { error: "Ese usuario o correo ya está registrado", values };

  const user = await db.user.create({
    data: { username, email, password: await bcrypt.hash(password, 12), termsAcceptedAt: new Date(), termsVersion: (await getLegal()).version },
  });
  await createSession(user.id, user.sessionVersion);
  void sendVerificationEmail(user).catch((e) => console.error("[verify]", e)); // en segundo plano
  redirect("/bienvenida");
}

// Hash falso para gastar el mismo tiempo cuando el usuario no existe (evita medir tiempos y
// descubrir qué usuarios están registrados).
let dummyHash: string | undefined;

export async function login(_: FormState, fd: FormData): Promise<FormState> {
  const raw = String(fd.get("id") ?? "").trim().slice(0, 120);
  const id = raw.toLowerCase();
  const password = String(fd.get("password") ?? "").slice(0, 200);
  const values = { id: raw };

  // Límite por cuenta (fuerza bruta a un usuario) y por IP (probar muchas cuentas)
  const ip = await clientIp();
  const kAcc = `login:acc:${id}`;
  const kIp = `login:ip:${ip}`;
  if (isLimited(kAcc, 5, 15 * MINUTE) || isLimited(kIp, 30, 15 * MINUTE)) return { error: TOO_MANY, values };

  const user = await db.user.findFirst({ where: { OR: [{ email: id }, { username: id }, { username: raw }] } });
  dummyHash ??= await bcrypt.hash("dummy-password-for-timing", 12);
  const ok = await bcrypt.compare(password, user?.password ?? dummyHash);

  if (!user || !ok) {
    recordHit(kAcc, 15 * MINUTE);
    recordHit(kIp, 15 * MINUTE);
    // Mismo mensaje en ambos casos: no revelamos si el usuario existe
    return { error: "Usuario o contraseña incorrectos", values };
  }
  if (!user.active) return { error: "Tu cuenta está suspendida", values };

  clearHits(kAcc);
  await createSession(user.id, user.sessionVersion);
  redirect(user.role === "STUDENT" ? "/" : "/admin");
}

export async function logout() {
  await destroySession();
  redirect("/");
}
