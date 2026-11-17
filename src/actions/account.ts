"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { verifyToken } from "@/lib/tokens";
import { checkPassword } from "@/lib/password";
import { sendResetEmail, sendVerificationEmail } from "@/lib/account-mail";
import { HOUR, TOO_MANY, clientIp, consume } from "@/lib/rate-limit";
import type { FormState } from "./auth";

const text = (v: FormDataEntryValue | null) => String(v ?? "").trim();
// Huella de la contraseña actual: cambia al cambiarla, así el enlace de restablecer sirve una sola vez
const fingerprint = (hash: string) => hash.slice(-12);

export async function resendVerification(): Promise<FormState> {
  const me = await requireUser();
  if (!consume(`verify:${me.id}`, 3, HOUR)) return { error: TOO_MANY };
  const user = await db.user.findUniqueOrThrow({ where: { id: me.id } });
  if (user.emailVerifiedAt) return { ok: "Tu correo ya está verificado" };
  const sent = await sendVerificationEmail(user);
  if (!sent) return { error: "No pudimos enviar el correo ahora. Inténtalo en unos minutos; si sigue igual, avisa en Sugerencias o por WhatsApp." };
  return { ok: `Te enviamos un enlace a ${user.email}. Revisa también la carpeta de spam.` };
}

export async function requestPasswordReset(_: FormState, fd: FormData): Promise<FormState> {
  const email = text(fd.get("email")).toLowerCase().slice(0, 120);
  const values = { email };
  if (!/^\S+@\S+\.\S+$/.test(email)) return { error: "Escribe un correo válido", values };
  const ip = await clientIp();
  if (!consume(`reset-ip:${ip}`, 5, HOUR) || !consume(`reset-mail:${email}`, 3, HOUR)) return { error: TOO_MANY, values };

  const user = await db.user.findUnique({ where: { email } });
  // Respuesta idéntica exista o no la cuenta (no revela quién está registrado) y el envío no se espera
  if (user?.active) void sendResetEmail(user, fingerprint(user.password)).catch((e) => console.error("[reset]", e));
  return { ok: "Si ese correo está registrado, te enviamos un enlace para elegir una contraseña nueva. Vence en 1 hora." };
}

export async function resetPassword(_: FormState, fd: FormData): Promise<FormState> {
  if (!consume(`reset-do:${await clientIp()}`, 10, HOUR)) return { error: TOO_MANY };
  const data = await verifyToken("reset", text(fd.get("token")));
  if (!data?.uid) return { error: "El enlace no es válido o ya venció. Pide uno nuevo." };

  const password = String(fd.get("password") ?? "");
  const confirm = String(fd.get("confirm") ?? "");
  const user = await db.user.findUnique({ where: { id: data.uid } });
  if (!user?.active || fingerprint(user.password) !== data.fp) return { error: "El enlace no es válido o ya se usó. Pide uno nuevo." };
  if (password !== confirm) return { error: "Las contraseñas no coinciden" };
  const weak = checkPassword(password, { username: user.username, email: user.email });
  if (weak) return { error: weak };

  await db.user.update({
    where: { id: user.id },
    data: {
      password: await bcrypt.hash(password, 12),
      sessionVersion: { increment: 1 }, // cierra todas las sesiones abiertas
      emailVerifiedAt: user.emailVerifiedAt ?? new Date(), // recibió el enlace: el correo es suyo
    },
  });
  redirect("/login?clave=ok");
}
