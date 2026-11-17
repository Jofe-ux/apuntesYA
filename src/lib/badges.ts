import "server-only";
import { db } from "./db";
import { notify } from "./notify";

export type BadgeIcon = "file" | "files" | "download" | "eye" | "star" | "life-buoy" | "users" | "flame";

// Catálogo de insignias. `test` recibe las estadísticas del autor.
type Stats = {
  notes: number;
  views: number;
  downloads: number;
  ratingCount: number;
  ratingAvg: number;
  requestsDone: number;
  followers: number;
  streak: number;
};

export const BADGES: Record<string, { label: string; description: string; icon: BadgeIcon; test: (s: Stats) => boolean }> = {
  FIRST_NOTE: { label: "Primer apunte", description: "Publicaste tu primer apunte", icon: "file", test: (s) => s.notes >= 1 },
  NOTES_5: { label: "Colaborador", description: "5 apuntes publicados", icon: "files", test: (s) => s.notes >= 5 },
  NOTES_20: { label: "Prolífico", description: "20 apuntes publicados", icon: "files", test: (s) => s.notes >= 20 },
  DOWNLOADS_100: { label: "100 descargas", description: "Tus apuntes suman 100 descargas", icon: "download", test: (s) => s.downloads >= 100 },
  DOWNLOADS_1000: { label: "1.000 descargas", description: "Tus apuntes suman 1.000 descargas", icon: "download", test: (s) => s.downloads >= 1000 },
  VIEWS_1000: { label: "Muy visto", description: "Tus apuntes suman 1.000 vistas", icon: "eye", test: (s) => s.views >= 1000 },
  TOP_RATED: { label: "Mejor valorado", description: "Promedio de 4,5 o más con 5+ reseñas", icon: "star", test: (s) => s.ratingCount >= 5 && s.ratingAvg >= 4.5 },
  HELPER: { label: "Salvavidas", description: "Respondiste un pedido de apunte", icon: "life-buoy", test: (s) => s.requestsDone >= 1 },
  FOLLOWERS_10: { label: "Con seguidores", description: "10 personas te siguen", icon: "users", test: (s) => s.followers >= 10 },
  STREAK_4: { label: "Racha de 4 semanas", description: "Publicaste 4 semanas seguidas", icon: "flame", test: (s) => s.streak >= 4 },
};

const WEEK = 7 * 24 * 3600 * 1000;
// Semana ISO aproximada: lunes 00:00 UTC como inicio (1970-01-05 fue lunes)
const weekIndex = (d: Date) => Math.floor((d.getTime() - 4 * 24 * 3600 * 1000) / WEEK);

/** Semanas consecutivas con al menos un apunte publicado (la semana actual puede estar vacía todavía). */
export async function uploadStreak(userId: string) {
  const notes = await db.note.findMany({ where: { authorId: userId, status: "APPROVED" }, select: { createdAt: true } });
  const weeks = new Set(notes.map((n) => weekIndex(n.createdAt)));
  const now = weekIndex(new Date());
  let w = weeks.has(now) ? now : now - 1;
  let streak = 0;
  while (weeks.has(w)) { streak++; w--; }
  return streak;
}

export async function getStats(userId: string): Promise<Stats> {
  const [agg, mine, followers] = await Promise.all([
    db.note.aggregate({
      where: { authorId: userId, status: "APPROVED" },
      _count: true,
      _sum: { views: true, downloads: true, ratingSum: true, ratingCount: true },
    }),
    db.note.findMany({ where: { authorId: userId }, select: { id: true } }),
    db.follow.count({ where: { authorId: userId } }),
  ]);
  const requestsDone = await db.noteRequest.count({ where: { fulfilledNoteId: { in: mine.map((n) => n.id) } } });
  const ratingCount = agg._sum.ratingCount ?? 0;
  return {
    notes: agg._count,
    views: agg._sum.views ?? 0,
    downloads: agg._sum.downloads ?? 0,
    ratingCount,
    ratingAvg: ratingCount ? (agg._sum.ratingSum ?? 0) / ratingCount : 0,
    requestsDone,
    followers,
    streak: await uploadStreak(userId),
  };
}

/** Otorga las insignias que ya se cumplen y avisa al usuario. Se llama tras eventos relevantes. */
export async function checkBadges(userId: string) {
  try {
    const [stats, have] = await Promise.all([getStats(userId), db.userBadge.findMany({ where: { userId } })]);
    const owned = new Set(have.map((b) => b.code));
    for (const [code, b] of Object.entries(BADGES)) {
      if (owned.has(code) || !b.test(stats)) continue;
      await db.userBadge.create({ data: { userId, code } });
      await notify(userId, {
        type: "BADGE",
        title: `Nueva insignia: ${b.label}`,
        body: b.description,
        href: "/perfil",
      });
    }
  } catch (e) {
    console.error("[badges]", e);
  }
}
