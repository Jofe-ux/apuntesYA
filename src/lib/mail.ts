import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import { mkdir, writeFile } from "fs/promises";
import path from "path";

export const appUrl = () => (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");

/**
 * Tres formas de enviar correo, en este orden de prioridad:
 *  1. BREVO_API_KEY   → API HTTPS de Brevo (300 correos/día gratis). Funciona en Render gratis.
 *  2. RESEND_API_KEY  → API HTTPS de Resend (necesita un dominio propio verificado).
 *  3. SMTP_HOST       → SMTP clásico (Gmail, etc.). Render GRATIS bloquea los puertos 25, 465 y 587.
 * Sin ninguna: en desarrollo se guarda en /outbox; en producción no se envía.
 */
export type MailProvider = "brevo" | "resend" | "smtp" | "none";
export function mailProvider(): MailProvider {
  if (process.env.BREVO_API_KEY) return "brevo";
  if (process.env.RESEND_API_KEY) return "resend";
  if (process.env.SMTP_HOST) return "smtp";
  return "none";
}
export const mailConfigured = () => mailProvider() !== "none";

const g = globalThis as unknown as { __mailer?: Transporter };
function transporter() {
  return (g.__mailer ??= nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT ?? 587),
    // 465 = TLS directo; 587/2525 = STARTTLS. SMTP_SECURE=true fuerza TLS directo.
    secure: process.env.SMTP_SECURE === "true" || Number(process.env.SMTP_PORT) === 465,
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
    connectionTimeout: 8_000,
    greetingTimeout: 8_000,
    socketTimeout: 15_000,
  }));
}

export type MailInput = { to: string; subject: string; html: string; text: string };
export type MailResult = { ok: true } | { ok: false; error: string };

/**
 * Remitente tal como se escribió en MAIL_FROM. Tolera comillas de más (en Render se pegan a veces con las comillas
 * del .env: "ApuntesYA <correo@dominio>") y espacios.
 */
export function normalizeFrom(raw: string) {
  return raw.trim().replace(/^["']+|["']+$/g, "").trim();
}

/** "ApuntesYA <correo@dominio>" o solo "correo@dominio" → { name, email } */
export function parseFrom(from: string) {
  const v = normalizeFrom(from);
  const m = v.match(/^"?([^"<]*?)"?\s*<\s*([^>\s]+)\s*>$/);
  return m ? { name: m[1].trim() || "ApuntesYA", email: m[2].trim() } : { name: "ApuntesYA", email: v };
}

async function postJson(url: string, headers: Record<string, string>, body: unknown): Promise<MailResult> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 15_000);
  try {
    const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body), signal: ctrl.signal });
    if (res.ok) return { ok: true };
    const detail = (await res.text().catch(() => "")).slice(0, 300);
    return { ok: false, error: `${res.status} ${detail}` };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Envía un correo y dice cómo salió. Nunca lanza: un correo caído no debe romper la acción del usuario.
 */
export async function sendMailDetailed(m: MailInput): Promise<MailResult> {
  const from = normalizeFrom(process.env.MAIL_FROM ?? "ApuntesYA <no-reply@apuntesya.local>");
  const provider = mailProvider();

  if (provider === "none") {
    if (process.env.NODE_ENV === "production") {
      console.warn(`[mail] sin proveedor de correo; no se envió "${m.subject}"`);
      return { ok: false, error: "No hay ningún proveedor de correo configurado (BREVO_API_KEY, RESEND_API_KEY o SMTP_HOST)." };
    }
    try {
      const dir = path.join(process.cwd(), "outbox");
      await mkdir(dir, { recursive: true });
      const base = `${Date.now()}-${m.to.replace(/[^a-z0-9@.]/gi, "_")}`;
      await writeFile(path.join(dir, `${base}.html`), m.html);
      await writeFile(path.join(dir, `${base}.txt`), `Para: ${m.to}\nAsunto: ${m.subject}\n\n${m.text}`);
      console.log(`[mail:dev] ${m.to} — ${m.subject} (guardado en outbox/)`);
      return { ok: true };
    } catch (e) {
      console.error("[mail:dev]", e);
      return { ok: false, error: e instanceof Error ? e.message : String(e) };
    }
  }

  let result: MailResult;
  if (provider === "brevo") {
    const sender = parseFrom(from);
    result = await postJson(
      process.env.BREVO_API_URL ?? "https://api.brevo.com/v3/smtp/email",
      { "api-key": process.env.BREVO_API_KEY! },
      { sender, to: [{ email: m.to }], subject: m.subject, htmlContent: m.html, textContent: m.text },
    );
  } else if (provider === "resend") {
    result = await postJson(
      process.env.RESEND_API_URL ?? "https://api.resend.com/emails",
      { Authorization: `Bearer ${process.env.RESEND_API_KEY}` },
      { from, to: [m.to], subject: m.subject, html: m.html, text: m.text },
    );
  } else {
    try {
      await transporter().sendMail({ from, to: m.to, subject: m.subject, html: m.html, text: m.text });
      result = { ok: true };
    } catch (e) {
      result = { ok: false, error: e instanceof Error ? e.message : String(e) };
    }
  }
  if (!result.ok) console.error(`[mail:${provider}] no se pudo enviar a ${m.to}: ${result.error}`);
  return result;
}

/** Igual que sendMailDetailed pero devuelve solo true/false. */
export async function sendMail(m: MailInput): Promise<boolean> {
  return (await sendMailDetailed(m)).ok;
}
