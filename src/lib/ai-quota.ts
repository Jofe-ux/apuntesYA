import "server-only";
import { db } from "./db";
import { getSettings } from "./settings";
import { PROVIDER_IDS, providerConfigured, providerInfo, type ProviderId } from "./ai";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

export type AiStatus = {
  dailyFree: number; // cupo diario efectivo (el mayor entre el gratis y el de un plan activo)
  freeLeft: number;
  credits: number;
  planUntil: string | null; // ISO si hay un plan activo
};

/** Inicio del día actual en Bolivia (UTC-4, sin horario de verano). El cupo se renueva a las 00:00 allí. */
export function startOfBoliviaDay(now = Date.now()) {
  return new Date(Math.floor((now - 4 * HOUR) / DAY) * DAY + 4 * HOUR);
}

export async function getAiStatus(userId: string): Promise<AiStatus> {
  const [{ aiDailyFree }, user, used] = await Promise.all([
    getSettings(),
    db.user.findUniqueOrThrow({ where: { id: userId }, select: { aiCredits: true, aiPlanDaily: true, aiPlanUntil: true } }),
    db.aiUsage.count({ where: { userId, source: "FREE", createdAt: { gte: startOfBoliviaDay() } } }),
  ]);
  const planActive = !!user.aiPlanUntil && user.aiPlanUntil > new Date() && user.aiPlanDaily > 0;
  const dailyFree = Math.max(aiDailyFree, planActive ? user.aiPlanDaily : 0);
  return {
    dailyFree,
    freeLeft: Math.max(0, dailyFree - used),
    credits: user.aiCredits,
    planUntil: planActive ? user.aiPlanUntil!.toISOString() : null,
  };
}

/** Proveedores que un estudiante puede elegir ahora: con clave configurada Y activados por el admin. */
export async function availableProviders() {
  const s = await getSettings();
  const enabled: Record<ProviderId, boolean> = { gemini: s.aiGemini, deepseek: s.aiDeepseek, groq: s.aiGroq };
  const list = PROVIDER_IDS.filter((p) => enabled[p] && providerConfigured(p)).map((p) => providerInfo(p));
  const def = list.find((p) => p.id === s.aiDefault)?.id ?? list[0]?.id ?? null;
  return { list, default: def };
}

/**
 * Avisos dentro de la web (no por correo): cupo agotado, plan por vencer y plan vencido.
 * Cada aviso se manda una sola vez por ciclo (se comprueba contra las notificaciones existentes).
 */
export async function aiNotices(userId: string, status?: AiStatus) {
  try {
    const [user, s] = await Promise.all([
      db.user.findUnique({ where: { id: userId }, select: { aiPlanDaily: true, aiPlanUntil: true } }),
      status ?? getAiStatus(userId),
    ]);
    if (!user) return;
    const sendOnce = async (type: string, since: Date, title: string, body: string) => {
      if (await db.notification.findFirst({ where: { userId, type, createdAt: { gte: since } }, select: { id: true } })) return;
      await db.notification.create({ data: { userId, type, title, body, href: "/creditos" } });
    };
    const now = new Date();
    if (s.freeLeft === 0 && s.credits === 0)
      await sendOnce("AI_QUOTA", startOfBoliviaDay(), "Se acabó tu cupo de IA de hoy", "Se renueva a medianoche (hora de Bolivia). También puedes conseguir más en “IA y créditos”.");
    if (user.aiPlanUntil && user.aiPlanDaily > 0) {
      const left = user.aiPlanUntil.getTime() - now.getTime();
      if (left <= 0)
        await sendOnce("AI_PLAN_END", new Date(user.aiPlanUntil.getTime() - 1), "Tu plan de IA venció", "Volviste al cupo gratis diario. Renueva tu plan cuando quieras.");
      else if (left <= 3 * DAY)
        await sendOnce("AI_PLAN_SOON", new Date(now.getTime() - 4 * DAY), "Tu plan de IA vence pronto", `Vence el ${user.aiPlanUntil.toLocaleDateString("es-BO", { day: "numeric", month: "long", timeZone: "America/La_Paz" })}.`);
    }
  } catch (e) {
    console.error("[aiNotices]", e);
  }
}
