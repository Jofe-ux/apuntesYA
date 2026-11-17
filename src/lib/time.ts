/** "hace 5 min", "hace 2 h", "hace 3 d" o la fecha corta si es más antigua. */
export function timeAgo(date: Date, now = new Date()) {
  const s = Math.max(0, Math.floor((now.getTime() - date.getTime()) / 1000));
  if (s < 60) return "ahora";
  if (s < 3600) return `hace ${Math.floor(s / 60)} min`;
  if (s < 86400) return `hace ${Math.floor(s / 3600)} h`;
  if (s < 7 * 86400) return `hace ${Math.floor(s / 86400)} d`;
  return date.toLocaleDateString("es-BO", { day: "numeric", month: "short" });
}
