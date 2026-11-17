import "server-only";
import { cache } from "react";
import { getSettings } from "./settings";
import { DEFAULT_PRIVACY, DEFAULT_TERMS } from "./legal-defaults";

export type Block =
  | { type: "h"; id: string; text: string }
  | { type: "p"; text: string }
  | { type: "ul"; items: string[] };

const slug = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** Texto sencillo → bloques. Nada de HTML: lo que escriba el admin siempre se muestra como texto. */
export function parseLegal(text: string): Block[] {
  const blocks: Block[] = [];
  let list: string[] | null = null;
  const flush = () => { if (list) { blocks.push({ type: "ul", items: list }); list = null; } };
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) { flush(); continue; }
    if (line.startsWith("# ")) { flush(); const t = line.slice(2).trim(); blocks.push({ type: "h", id: slug(t), text: t }); }
    else if (line.startsWith("- ")) (list ??= []).push(line.slice(2).trim());
    else { flush(); blocks.push({ type: "p", text: line }); }
  }
  flush();
  return blocks;
}

/** Textos legales ya listos para mostrar (con los marcadores reemplazados). */
export const getLegal = cache(async () => {
  const s = await getSettings();
  const date = s.legalUpdatedAt
    ? new Date(s.legalUpdatedAt).toLocaleDateString("es-BO", { day: "numeric", month: "long", year: "numeric" })
    : "versión inicial";
  // Nunca se publica por defecto el correo de envío (SMTP_USER): podría ser tu correo personal.
  // Hasta que el admin defina uno, los textos dicen "nuestro correo de contacto".
  const email = s.contactEmail || "nuestro correo de contacto";
  const fill = (t: string) => t.replaceAll("{{nombre}}", s.legalName).replaceAll("{{correo}}", email).replaceAll("{{fecha}}", date);
  return {
    name: s.legalName,
    email,
    date,
    // Identifica la versión para saber qué texto aceptó cada usuario
    version: s.legalUpdatedAt || "plantilla-1",
    terms: parseLegal(fill(s.termsContent.trim() || DEFAULT_TERMS)),
    privacy: parseLegal(fill(s.privacyContent.trim() || DEFAULT_PRIVACY)),
  };
});
