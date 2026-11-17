import "server-only";
import { db } from "./db";

type Tx = Pick<typeof db, "purchase" | "withdrawal">;

/**
 * Saldo del autor = ventas confirmadas (su parte) − retiros pendientes o pagados.
 * Un retiro rechazado devuelve el dinero al saldo automáticamente.
 */
export async function getWallet(userId: string, client: Tx = db) {
  const [sales, held, paid] = await Promise.all([
    client.purchase.aggregate({ where: { status: "PAID", note: { authorId: userId } }, _sum: { authorShare: true }, _count: true }),
    client.withdrawal.aggregate({ where: { userId, status: "PENDING" }, _sum: { amount: true } }),
    client.withdrawal.aggregate({ where: { userId, status: "PAID" }, _sum: { amount: true } }),
  ]);
  const earned = sales._sum.authorShare ?? 0;
  const pending = held._sum.amount ?? 0;
  const withdrawn = paid._sum.amount ?? 0;
  return { earned, pending, withdrawn, available: earned - pending - withdrawn, sales: sales._count };
}
