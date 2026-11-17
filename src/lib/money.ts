// Todos los montos se guardan en centavos de Bs (enteros) para evitar errores de decimales.

export function formatBs(cents: number) {
  return `Bs ${(cents / 100).toLocaleString("es-BO", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/** "12,5" | "12.50" -> 1250. Devuelve null si no es un monto válido. */
export function parseBs(input: string): number | null {
  const clean = input.trim().replace(",", ".");
  if (!/^\d{1,6}(\.\d{1,2})?$/.test(clean)) return null;
  return Math.round(parseFloat(clean) * 100);
}

/** Reparte un monto: el autor recibe el porcentaje (redondeado) y la plataforma el resto. */
export function splitAmount(amount: number, authorPercent: number) {
  const authorShare = Math.floor((amount * authorPercent) / 100);
  return { authorShare, platformShare: amount - authorShare };
}

export const MAX_PRICE_CENTS = 50_000; // Bs 500 por apunte (tope de seguridad)
