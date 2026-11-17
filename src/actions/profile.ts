"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { saveFile, deleteStored } from "@/lib/storage";
import { createSession } from "@/lib/session";
import { sendVerificationEmail } from "@/lib/account-mail";
import { checkPassword, RESERVED_USERNAMES } from "@/lib/password";
import { fileMatchesExt, IMAGE_EXT } from "@/lib/file-sniff";
import { HOUR, MINUTE, TOO_MANY, clearHits, consume, isLimited, recordHit } from "@/lib/rate-limit";
import { validCareer } from "@/lib/careers";
import type { FormState } from "./auth";

export async function updateProfile(_: FormState, fd: FormData): Promise<FormState> {
  const me = await requireUser();
  if (!consume(`profile:${me.id}`, 20, HOUR)) return { error: TOO_MANY };
  const username = String(fd.get("username") ?? "").trim();
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const phone = String(fd.get("phone") ?? "").trim().slice(0, 20) || null;
  const studentId = String(fd.get("studentId") ?? "").trim().slice(0, 30) || null;
  const universityId = String(fd.get("universityId") ?? "") || null;
  const careerId = await validCareer(String(fd.get("careerId") ?? "") || null, universityId);

  if (!/^[a-z0-9_.]{3,24}$/.test(username))
    return { error: "Usuario inválido (3-24 caracteres: minúsculas, números, . y _)" };
  if (username !== me.username && RESERVED_USERNAMES.has(username)) return { error: "Ese nombre de usuario está reservado" };
  if (!/^\S+@\S+\.\S+$/.test(email)) return { error: "Correo inválido" };
  const clash = await db.user.findFirst({ where: { id: { not: me.id }, OR: [{ username }, { email }] } });
  if (clash) return { error: "Ese usuario o correo ya está en uso" };

  let avatar: string | undefined;
  const file = fd.get("avatar");
  if (file instanceof File && file.size > 0) {
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type))
      return { error: "La foto debe ser PNG, JPG o WebP" };
    if (file.size > 2 * 1024 * 1024) return { error: "La foto no debe pasar de 2 MB" };
    // El tipo MIME lo declara el navegador: comprobamos que el contenido sea realmente esa imagen
    if (!(await fileMatchesExt(file, IMAGE_EXT[file.type]))) return { error: "El archivo no es una imagen válida" };
    const old = await db.user.findUnique({ where: { id: me.id }, select: { avatar: true } });
    avatar = await saveFile(file, "avatars");
    if (old?.avatar) await deleteStored(old.avatar);
  }

  const emailChanged = email !== me.email;
  const updated = await db.user.update({
    where: { id: me.id },
    data: {
      username, email, phone, studentId, universityId, careerId,
      ...(avatar ? { avatar } : {}),
      // Un correo nuevo vuelve a quedar sin verificar
      ...(emailChanged ? { emailVerifiedAt: null } : {}),
    },
  });
  if (emailChanged) void sendVerificationEmail(updated).catch((e) => console.error("[verify]", e));
  revalidatePath("/", "layout");
  return { ok: emailChanged ? "Perfil actualizado. Te enviamos un enlace para confirmar tu nuevo correo." : "Perfil actualizado" };
}

export async function changePassword(_: FormState, fd: FormData): Promise<FormState> {
  const me = await requireUser();
  const current = String(fd.get("current") ?? "");
  const next = String(fd.get("next") ?? "");
  const confirm = String(fd.get("confirm") ?? "");

  const key = `pwd:${me.id}`;
  if (isLimited(key, 5, 15 * MINUTE)) return { error: TOO_MANY };

  const user = await db.user.findUniqueOrThrow({ where: { id: me.id } });
  if (!(await bcrypt.compare(current, user.password))) {
    recordHit(key, 15 * MINUTE);
    return { error: "La contraseña actual no es correcta" };
  }
  if (next !== confirm) return { error: "Las contraseñas nuevas no coinciden" };
  const weak = checkPassword(next, { username: user.username, email: user.email });
  if (weak) return { error: weak };
  if (await bcrypt.compare(next, user.password)) return { error: "La nueva contraseña debe ser distinta de la actual" };

  // sessionVersion + 1 cierra las sesiones abiertas en otros dispositivos; esta se renueva
  const updated = await db.user.update({
    where: { id: me.id },
    data: { password: await bcrypt.hash(next, 12), sessionVersion: { increment: 1 } },
  });
  clearHits(key);
  await createSession(updated.id, updated.sessionVersion);
  return { ok: "Contraseña actualizada. Se cerró la sesión en tus otros dispositivos." };
}

export async function logoutEverywhere() {
  const me = await requireUser();
  const updated = await db.user.update({ where: { id: me.id }, data: { sessionVersion: { increment: 1 } } });
  await createSession(updated.id, updated.sessionVersion);
  revalidatePath("/perfil");
}

export async function acceptTerms() {
  const me = await requireUser();
  const { getLegal } = await import("@/lib/legal");
  await db.user.update({ where: { id: me.id }, data: { termsAcceptedAt: new Date(), termsVersion: (await getLegal()).version } });
  revalidatePath("/perfil");
}

/** Pantalla de bienvenida: guarda universidad y carrera (ambas opcionales). */
export async function saveOnboarding(fd: FormData) {
  const me = await requireUser();
  const uni = await db.university.findFirst({ where: { id: String(fd.get("universityId") ?? ""), approved: true }, select: { id: true } });
  const universityId = uni?.id ?? null;
  const careerId = await validCareer(String(fd.get("careerId") ?? "") || null, universityId);
  await db.user.update({ where: { id: me.id }, data: { universityId, careerId } });
  revalidatePath("/", "layout");
  redirect("/");
}
