import { cookies } from "next/headers";
import { randomUUID } from "crypto";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { startOfBoliviaDay } from "@/lib/ai-quota";

const DEVICE_COOKIE = "did";

/** AAAA-MM-DD del día actual en Bolivia (UTC-4): la vista se "reinicia" a medianoche allí. */
function boliviaDay() {
  return new Date(startOfBoliviaDay().getTime() + 12 * 3_600_000).toISOString().slice(0, 10);
}

// POST /api/view/:noteId -> suma 1 vista como máximo por cuenta (o por dispositivo, sin cuenta) y día
export async function POST(_: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const note = await db.note.findUnique({ where: { id }, select: { id: true, authorId: true, status: true } });
  if (!note || note.status !== "APPROVED") return Response.json({ counted: false });

  const me = await getCurrentUser();
  if (me?.id === note.authorId) return Response.json({ counted: false }); // el autor no suma a sus propios apuntes

  // Sin sesión: un identificador anónimo guardado en el dispositivo (cookie de 1 año)
  const jar = await cookies();
  let device = jar.get(DEVICE_COOKIE)?.value;
  if (!me && !/^[0-9a-f-]{36}$/.test(device ?? "")) {
    device = randomUUID();
    jar.set(DEVICE_COOKIE, device, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 365 * 24 * 3600 });
  }
  const viewer = me ? `u:${me.id}` : `d:${device}`;

  try {
    await db.noteView.create({ data: { noteId: id, viewer, day: boliviaDay() } });
  } catch {
    return Response.json({ counted: false }); // ya contó hoy (clave única)
  }
  await db.note.update({ where: { id }, data: { views: { increment: 1 } } });
  // Limpieza ocasional de registros viejos (solo importa el día de hoy)
  if (Math.random() < 0.02) await db.noteView.deleteMany({ where: { createdAt: { lt: new Date(Date.now() - 3 * 24 * 3600 * 1000) } } }).catch(() => {});
  return Response.json({ counted: true });
}
