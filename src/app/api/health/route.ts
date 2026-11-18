import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

// GET /api/health -> respuesta mínima para monitores y "pings" (cron-job.org, UptimeRobot…).
// También toca la base de datos: así mantiene despierta la web (Render) y la base (Neon).
export async function GET() {
  try {
    await db.$queryRaw`SELECT 1`;
    return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ ok: false }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}

export const HEAD = GET;
