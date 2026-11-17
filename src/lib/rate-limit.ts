import "server-only";
import { headers } from "next/headers";

// Límite de intentos en memoria (ventana deslizante).
// Sirve para una sola instancia del servidor; si despliegas varias, migra a Redis/Upstash
// manteniendo estas mismas funciones.
const g = globalThis as unknown as { __hits?: Map<string, number[]> };
const hits = (g.__hits ??= new Map<string, number[]>());

function recent(key: string, windowMs: number) {
  const now = Date.now();
  const list = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (list.length) hits.set(key, list);
  else hits.delete(key);
  return list;
}

/** ¿Ya superó `max` eventos en la ventana? (no registra nada) */
export function isLimited(key: string, max: number, windowMs: number) {
  return recent(key, windowMs).length >= max;
}

export function recordHit(key: string, windowMs: number) {
  const list = recent(key, windowMs);
  list.push(Date.now());
  hits.set(key, list);
  // Evita que el mapa crezca sin límite
  if (hits.size > 20_000) for (const k of hits.keys()) { hits.delete(k); if (hits.size < 10_000) break; }
}

export function clearHits(key: string) {
  hits.delete(key);
}

/** Registra el evento y devuelve false si ya superó el máximo en la ventana. */
export function consume(key: string, max: number, windowMs: number) {
  if (isLimited(key, max, windowMs)) return false;
  recordHit(key, windowMs);
  return true;
}

export const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;
export const DAY_MS = 24 * HOUR;

/** IP del cliente. Detrás de un proxy/CDN de confianza llega en x-forwarded-for. */
export async function clientIp() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "local";
}

export const TOO_MANY = "Demasiados intentos. Espera unos minutos e inténtalo de nuevo.";
