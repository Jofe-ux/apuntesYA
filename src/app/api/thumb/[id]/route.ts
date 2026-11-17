import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { readStored } from "@/lib/storage";

// GET /api/thumb/:noteId -> miniatura WebP de la primera página del archivo principal
export async function GET(_: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const note = await db.note.findUnique({ where: { id }, select: { thumbnail: true, status: true, authorId: true } });
  if (!note?.thumbnail) return new Response("Sin miniatura", { status: 404 });

  if (note.status !== "APPROVED") {
    const me = await getCurrentUser();
    if (!me || (me.id !== note.authorId && me.role === "STUDENT")) return new Response("No encontrado", { status: 404 });
  }
  try {
    const data = await readStored(note.thumbnail);
    return new Response(new Uint8Array(data), {
      headers: {
        "Content-Type": "image/webp",
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": note.status === "APPROVED" ? "public, max-age=86400" : "private, max-age=60",
      },
    });
  } catch {
    return new Response("Sin miniatura", { status: 404 });
  }
}
