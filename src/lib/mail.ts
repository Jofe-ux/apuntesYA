import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import { mkdir, writeFile } from "fs/promises";
import path from "path";

export const appUrl = () => (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
export const mailConfigured = () => !!process.env.SMTP_HOST;

const g = globalThis as unknown as { __mailer?: Transporter };
function transporter() {
  return (g.__mailer ??= nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT ?? 587),
    // 465 = TLS directo; 587 = STARTTLS. SMTP_SECURE=true fuerza TLS directo.
    secure: process.env.SMTP_SECURE === "true" || Number(process.env.SMTP_PORT) === 465,
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
    connectionTimeout: 8_000,
    greetingTimeout: 8_000,
    socketTimeout: 15_000,
  }));
}

export type MailInput = { to: string; subject: string; html: string; text: string };

/**
 * Envía un correo. Devuelve false (sin lanzar) si falla: un correo caído nunca debe romper
 * la acción del usuario. Sin SMTP configurado:
 *  - desarrollo: guarda el correo en /outbox para poder abrirlo y probar los enlaces;
 *  - producción: avisa en consola y no envía.
 */
export async function sendMail(m: MailInput): Promise<boolean> {
  const from = process.env.MAIL_FROM ?? "ApuntesYA <no-reply@apuntesya.local>";
  if (!mailConfigured()) {
    if (process.env.NODE_ENV === "production") {
      console.warn(`[mail] SMTP no configurado; no se envió "${m.subject}"`);
      return false;
    }
    try {
      const dir = path.join(process.cwd(), "outbox");
      await mkdir(dir, { recursive: true });
      const base = `${Date.now()}-${m.to.replace(/[^a-z0-9@.]/gi, "_")}`;
      await writeFile(path.join(dir, `${base}.html`), m.html);
      await writeFile(path.join(dir, `${base}.txt`), `Para: ${m.to}\nAsunto: ${m.subject}\n\n${m.text}`);
      console.log(`[mail:dev] ${m.to} — ${m.subject} (guardado en outbox/)`);
      return true;
    } catch (e) {
      console.error("[mail:dev]", e);
      return false;
    }
  }
  try {
    await transporter().sendMail({
      from,
      to: m.to,
      subject: m.subject,
      html: m.html,
      text: m.text,
    });
    return true;
  } catch (e) {
    console.error("[mail] no se pudo enviar:", e instanceof Error ? e.message : e);
    return false;
  }
}
