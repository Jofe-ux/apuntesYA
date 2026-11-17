import "server-only";
import { db } from "./db";

export type NotifyInput = { type: string; title: string; body?: string; href?: string };

/** Crea una notificación. Nunca lanza: un fallo aquí no debe romper la acción que la origina. */
export async function notify(userId: string, n: NotifyInput) {
  try {
    await db.notification.create({ data: { userId, ...n } });
  } catch (e) {
    console.error("[notify]", e);
  }
}

export async function notifyMany(userIds: string[], n: NotifyInput) {
  if (userIds.length === 0) return;
  try {
    await db.notification.createMany({ data: userIds.map((userId) => ({ userId, ...n })) });
  } catch (e) {
    console.error("[notifyMany]", e);
  }
}
