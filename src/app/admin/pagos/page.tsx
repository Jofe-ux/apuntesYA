import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { confirmPurchase, rejectPurchase } from "@/actions/sales";
import { confirmAiOrder, rejectAiOrder } from "@/actions/aistore";
import { formatBs } from "@/lib/money";

export default async function PaymentsPage() {
  await requireAdmin();
  const [aiPending, aiRecent] = await Promise.all([
    db.aiOrder.findMany({ where: { status: "PENDING" }, orderBy: { createdAt: "asc" }, include: { user: { select: { username: true, email: true } } } }),
    db.aiOrder.findMany({ where: { status: { not: "PENDING" } }, orderBy: { resolvedAt: "desc" }, take: 8, include: { user: { select: { username: true } } } }),
  ]);
  const [pending, recent] = await Promise.all([
    db.purchase.findMany({
      where: { status: "PENDING" },
      orderBy: { createdAt: "asc" },
      include: { note: { select: { id: true, title: true } }, buyer: { select: { username: true, email: true } } },
    }),
    db.purchase.findMany({
      where: { status: { not: "PENDING" } },
      orderBy: { resolvedAt: "desc" },
      take: 15,
      include: { note: { select: { id: true, title: true } }, buyer: { select: { username: true } } },
    }),
  ]);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Pagos por verificar ({pending.length})</h1>
      <p className="text-sm text-ink-2">
        Compara el comprobante con tu extracto bancario antes de confirmar: monto exacto y que la transferencia exista.
      </p>
      {pending.length === 0 && <p className="card p-6 text-center text-ink-2">No hay pagos pendientes.</p>}
      <ul className="space-y-3">
        {pending.map((p) => (
          <li key={p.id} className="card space-y-3 p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <Link href={`/apuntes/${p.note.id}`} className="font-semibold hover:text-brand-ink">{p.note.title}</Link>
                <p className="text-xs text-ink-2">
                  @{p.buyer.username} · {p.buyer.email} · {p.createdAt.toLocaleString("es-BO")}
                  {p.reference && <> · Ref: {p.reference}</>}
                </p>
              </div>
              <p className="text-lg font-bold">{formatBs(p.amount)}</p>
            </div>
            <a href={`/api/receipt/${p.id}`} target="_blank" rel="noreferrer" className="btn-ghost inline-flex">Ver comprobante ↗</a>
            <div className="flex flex-wrap items-center gap-2">
              <form action={confirmPurchase.bind(null, p.id)}><button className="btn !py-1.5">Confirmar pago</button></form>
              <form action={rejectPurchase.bind(null, p.id)} className="flex gap-1">
                <input name="reason" className="input !py-1.5" placeholder="Motivo del rechazo" />
                <button className="btn-danger">Rechazar</button>
              </form>
            </div>
          </li>
        ))}
      </ul>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Pagos de IA por verificar ({aiPending.length})</h2>
        {aiPending.length === 0 && <p className="card p-5 text-center text-sm text-ink-2">No hay pagos de IA pendientes.</p>}
        <ul className="space-y-3">
          {aiPending.map((o) => (
            <li key={o.id} className="card space-y-3 p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-semibold">
                    {o.itemName}{" "}
                    <span className="text-xs font-normal text-ink-2">
                      {o.kind === "PLAN" ? `plan · ${o.planDaily}/día · ${o.planDays} días` : `${o.credits} créditos`}
                    </span>
                  </p>
                  <p className="text-xs text-ink-2">
                    @{o.user.username} · {o.user.email} · {o.createdAt.toLocaleString("es-BO")}
                    {o.reference && <> · Ref: {o.reference}</>}
                  </p>
                </div>
                <p className="text-lg font-bold">{formatBs(o.amount)}</p>
              </div>
              <a href={`/api/receipt/${o.id}`} target="_blank" rel="noreferrer" className="btn-ghost inline-flex">Ver comprobante ↗</a>
              <div className="flex flex-wrap items-center gap-2">
                <form action={confirmAiOrder.bind(null, o.id)}><button className="btn !py-1.5">Confirmar pago</button></form>
                <form action={rejectAiOrder.bind(null, o.id)} className="flex gap-1">
                  <input name="reason" className="input !py-1.5" placeholder="Motivo del rechazo" />
                  <button className="btn-danger">Rechazar</button>
                </form>
              </div>
            </li>
          ))}
        </ul>
        {aiRecent.length > 0 && (
          <p className="text-xs text-ink-2">
            Últimos de IA: {aiRecent.map((o) => `@${o.user.username} ${o.itemName} ${formatBs(o.amount)} (${o.status === "PAID" ? "confirmado" : "rechazado"})`).join(" · ")}
          </p>
        )}
      </section>

      {recent.length > 0 && (
        <section className="card p-4">
          <h2 className="mb-2 font-semibold">Últimos resueltos</h2>
          <ul className="divide-y divide-line text-sm">
            {recent.map((p) => (
              <li key={p.id} className="flex flex-wrap justify-between gap-2 py-2">
                <span className="truncate">@{p.buyer.username} · {p.note.title}</span>
                <span className={p.status === "PAID" ? "text-good-ink" : "text-bad-ink"}>
                  {formatBs(p.amount)} · {p.status === "PAID" ? "Confirmado" : "Rechazado"}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
