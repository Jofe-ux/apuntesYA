import { db } from "@/lib/db";
import { readStored } from "@/lib/storage";

const TYPES: Record<string, string> = { ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp" };

export async function GET(_: Request, ctx: { params: Promise<{ username: string }> }) {
  const { username } = await ctx.params;
  const user = await db.user.findUnique({ where: { username }, select: { avatar: true } });
  if (!user?.avatar) return new Response("Sin foto", { status: 404 });
  const ext = user.avatar.slice(user.avatar.lastIndexOf(".")).toLowerCase();
  try {
    const data = await readStored(user.avatar);
    return new Response(new Uint8Array(data), {
      headers: {
        "Content-Type": TYPES[ext] ?? "application/octet-stream",
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "public, max-age=300",
      },
    });
  } catch {
    return new Response("Sin foto", { status: 404 });
  }
}
