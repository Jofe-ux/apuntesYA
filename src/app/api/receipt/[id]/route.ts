import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { readStored } from "@/lib/storage";

const TYPES: Record<string, string> = { ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".pdf": "application/pdf" };

// Comprobante de pago: solo lo ve el comprador y los admins
export async function GET(_: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const me = await getCurrentUser();
  // Puede ser el comprobante de un apunte o de un pedido de IA
  const bought = await db.purchase.findUnique({ where: { id }, select: { receipt: true, buyerId: true } });
  const p = bought ?? (await db.aiOrder.findUnique({ where: { id }, select: { receipt: true, userId: true } }).then((o) => (o ? { receipt: o.receipt, buyerId: o.userId } : null)));
  if (!me || !p || (me.id !== p.buyerId && me.role !== "ADMIN")) return new Response("No encontrado", { status: 404 });
  const ext = p.receipt.slice(p.receipt.lastIndexOf(".")).toLowerCase();
  try {
    return new Response(new Uint8Array(await readStored(p.receipt)), {
      headers: {
        "Content-Type": TYPES[ext] ?? "application/octet-stream",
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store",
        ...(ext === ".pdf" ? {} : { "Content-Security-Policy": "sandbox" }),
      },
    });
  } catch {
    return new Response("No disponible", { status: 404 });
  }
}
