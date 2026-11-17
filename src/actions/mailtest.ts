"use server";

import { requireAdmin } from "@/lib/auth";
import { appUrl, mailProvider, sendMailDetailed } from "@/lib/mail";
import { renderMail } from "@/lib/mail-template";
import { MINUTE, TOO_MANY, consume } from "@/lib/rate-limit";
import type { FormState } from "./auth";

/** El administrador envía un correo de prueba y ve el motivo exacto si falla. */
export async function sendTestMail(_: FormState, fd: FormData): Promise<FormState> {
  const me = await requireAdmin();
  if (!consume(`mailtest:${me.id}`, 5, MINUTE)) return { error: TOO_MANY };
  const to = String(fd.get("to") ?? "").trim().toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(to)) return { error: "Escribe un correo válido." };
  const { html, text } = renderMail({
    heading: "Correo de prueba",
    paragraphs: ["Si estás leyendo esto, el envío de correos de ApuntesYA funciona.", `Enviado con: ${mailProvider()}.`],
    cta: { label: "Abrir ApuntesYA", url: appUrl() },
    footer: "Mensaje de prueba enviado desde el panel de administración.",
  });
  const r = await sendMailDetailed({ to, subject: "Prueba de correo · ApuntesYA", html, text });
  return r.ok
    ? { ok: `Enviado a ${to} (${mailProvider()}). Revisa la bandeja de entrada y el spam.` }
    : { error: `No se pudo enviar: ${r.error}` };
}
