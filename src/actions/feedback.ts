"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireAdmin, requireUser } from "@/lib/auth";
import { notify, notifyMany } from "@/lib/notify";
import { HOUR, TOO_MANY, consume } from "@/lib/rate-limit";
import type { FormState } from "./auth";

const KINDS = ["BUG", "IDEA", "OTHER"] as const;
const STATUSES = ["NEW", "SEEN", "DONE"] as const;
const text = (v: FormDataEntryValue | null) => String(v ?? "").trim();

/** Un usuario envía una sugerencia o reporta un error. */
export async function sendFeedback(_: FormState, fd: FormData): Promise<FormState> {
  const me = await requireUser();
  if (!consume(`feedback:${me.id}`, 8, HOUR)) return { error: TOO_MANY };
  const kind = text(fd.get("kind"));
  const message = text(fd.get("message"));
  const page = text(fd.get("page")).slice(0, 200) || null;
  if (!(KINDS as readonly string[]).includes(kind)) return { error: "Elige qué tipo de mensaje es." };
  if (message.length < 10) return { error: "Cuéntanos un poco más (mínimo 10 caracteres)." };
  if (message.length > 2000) return { error: "El mensaje es muy largo (máximo 2000 caracteres)." };

  await db.feedback.create({ data: { userId: me.id, kind, message, page: page?.startsWith("/") ? page : null } });

  // Avisa a los administradores dentro de la web
  const admins = await db.user.findMany({ where: { role: "ADMIN", active: true, id: { not: me.id } }, select: { id: true } });
  await notifyMany(admins.map((a) => a.id), {
    type: "FEEDBACK",
    title: kind === "BUG" ? "Nuevo reporte de error" : "Nueva sugerencia",
    body: message.slice(0, 120),
    href: "/admin/sugerencias",
  });
  revalidatePath("/sugerencias");
  return { ok: "¡Gracias! Recibimos tu mensaje y lo revisaremos pronto." };
}

/** El administrador cambia el estado de una sugerencia. */
export async function setFeedbackStatus(id: string, status: string) {
  await requireAdmin();
  if (!(STATUSES as readonly string[]).includes(status)) return;
  await db.feedback.update({ where: { id }, data: { status } });
  revalidatePath("/admin/sugerencias");
  revalidatePath("/sugerencias");
}

/** El administrador responde: queda guardado, se marca como resuelta y el usuario recibe un aviso. */
export async function replyFeedback(id: string, fd: FormData) {
  await requireAdmin();
  const reply = text(fd.get("reply")).slice(0, 1000);
  if (reply.length < 2) return;
  const f = await db.feedback.update({ where: { id }, data: { reply, repliedAt: new Date(), status: "DONE" } });
  await notify(f.userId, { type: "FEEDBACK_REPLY", title: "Respondimos tu sugerencia", body: reply.slice(0, 120), href: "/sugerencias" });
  revalidatePath("/admin/sugerencias");
  revalidatePath("/sugerencias");
}

export async function deleteFeedback(id: string) {
  await requireAdmin();
  await db.feedback.delete({ where: { id } }).catch(() => {});
  revalidatePath("/admin/sugerencias");
}
