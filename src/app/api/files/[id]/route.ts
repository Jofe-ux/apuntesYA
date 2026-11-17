import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { readStored } from "@/lib/storage";
import { canAccessFiles } from "@/lib/access";
import { HOUR, MINUTE, clientIp, consume } from "@/lib/rate-limit";
import { isImage, isPdf } from "@/lib/formats";
import { notify } from "@/lib/notify";
import { checkBadges } from "@/lib/badges";

// GET /api/files/:id            -> vista (inline) solo para PDF e imágenes
// GET /api/files/:id?download=1 -> descarga y cuenta la descarga
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const file = await db.noteFile.findUnique({ where: { id }, include: { note: true } });
  if (!file) return new Response("No encontrado", { status: 404 });

  // Requiere sesión. Gratis+aprobado: cualquier usuario con cuenta. De pago: autor, staff o comprador con pago confirmado.
  const me = await getCurrentUser();
  // Sin cuenta no se entrega ningún archivo (ni para ver ni para descargar): solo la miniatura de la primera página
  if (!me) return new Response("Ingresa o crea tu cuenta gratis para ver y descargar este archivo", { status: 401 });
  if (!(await canAccessFiles(file.note, me))) {
    const hidden = file.note.status !== "APPROVED";
    return new Response(hidden ? "No encontrado" : "Este apunte requiere compra", { status: hidden ? 404 : 402 });
  }

  let data: Buffer;
  try {
    data = await readStored(file.storedName);
  } catch {
    return new Response("Archivo no disponible", { status: 404 });
  }

  const download = new URL(req.url).searchParams.get("download") === "1";
  const who = me?.id ?? (await clientIp());
  // Freno al raspado masivo de archivos
  if (!consume(`dl:${who}`, 120, 10 * MINUTE)) return new Response("Demasiadas solicitudes", { status: 429 });
  const canInline = isPdf(file.mimeType) || isImage(file.mimeType);
  if (download && me?.id !== file.note.authorId && consume(`dlcount:${who}:${file.id}`, 1, HOUR)) {
    const upd = await db.note.update({ where: { id: file.noteId }, data: { downloads: { increment: 1 } } });
    // Avisamos al autor solo en hitos, para no inundarlo de notificaciones
    if ([1, 10, 50, 100, 500, 1000].includes(upd.downloads)) {
      await notify(upd.authorId, { type: "DOWNLOADS", title: upd.downloads === 1 ? "Alguien descargó tu apunte" : `Tu apunte llegó a ${upd.downloads} descargas`, body: upd.title, href: `/apuntes/${upd.id}` });
      await checkBadges(upd.authorId);
    }
  }

  const disposition = download || !canInline ? "attachment" : "inline";
  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": file.mimeType,
      "Content-Disposition": `${disposition}; filename*=UTF-8''${encodeURIComponent(file.originalName)}`,
      "X-Content-Type-Options": "nosniff",
      ...(isPdf(file.mimeType) ? {} : { "Content-Security-Policy": "sandbox" }), // sandbox rompe el visor PDF
      "Cache-Control": "private, no-store",
    },
  });
}
