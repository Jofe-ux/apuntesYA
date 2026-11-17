import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { formatBs } from "@/lib/money";
import { payWithdrawal, rejectWithdrawal, setSalesEnabled } from "@/actions/sales";
import { SettingsForm } from "@/components/sales-forms";
import Link from "next/link";

export default async function Earnings() {
  await requireAdmin();
  const [aiRev, aiPendingCount] = await Promise.all([
    db.aiOrder.aggregate({ where: { status: "PAID" }, _sum: { amount: true }, _count: true }),
    db.aiOrder.count({ where: { status: "PENDING" } }),
  ]);
  const [settings, paid, held, withdrawn, pending, recent] = await Promise.all([
    getSettings(),
    db.purchase.aggregate({ where: { status: "PAID" }, _sum: { amount: true, platformShare: true, authorShare: true }, _count: true }),
    db.withdrawal.aggregate({ where: { status: "PENDING" }, _sum: { amount: true } }),
    db.withdrawal.aggregate({ where: { status: "PAID" }, _sum: { amount: true } }),
    db.withdrawal.findMany({
      where: { status: "PENDING" },
      orderBy: { createdAt: "asc" },
      include: { user: { select: { username: true, email: true, phone: true } } },
    }),
    db.withdrawal.findMany({
      where: { status: { not: "PENDING" } },
      orderBy: { resolvedAt: "desc" },
      take: 10,
      include: { user: { select: { username: true } } },
    }),
  ]);

  const authorsOwed = (paid._sum.authorShare ?? 0) - (withdrawn._sum.amount ?? 0); // incluye lo ya solicitado
  const stats: [string, string, string?][] = [
    ["Ingresos de la plataforma", formatBs(paid._sum.platformShare ?? 0), "Tu parte de las ventas confirmadas"],
    ["Ventas confirmadas", String(paid._count), formatBs(paid._sum.amount ?? 0) + " cobrados en total"],
    ["Adeudado a autores", formatBs(authorsOwed), "Saldo de autores aún no pagado"],
    ["Retiros por pagar", formatBs(held._sum.amount ?? 0), `${pending.length} solicitud(es)`],
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Ventas y ganancias</h1>

      <form action={setSalesEnabled.bind(null, !settings.salesEnabled)} className="card flex items-center justify-between gap-4 p-5">
        <div className="min-w-0">
          <h2 className="font-semibold">Venta de apuntes</h2>
          <p className="mt-0.5 max-w-xl text-sm text-ink-2">
            {settings.salesEnabled
              ? "Activada: los autores pueden poner precio y los estudiantes pueden comprar con QR."
              : "Desactivada: todos los apuntes son gratis y no se muestran precios ni compras. Ideal para ganar usuarios al inicio."}
          </p>
        </div>
        <button
          role="switch"
          aria-checked={settings.salesEnabled}
          aria-label="Activar o desactivar la venta de apuntes"
          className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${settings.salesEnabled ? "bg-brand" : "bg-line-strong"}`}
        >
          <span className={`absolute left-0.5 top-0.5 size-6 rounded-full bg-white shadow transition-transform ${settings.salesEnabled ? "translate-x-5" : ""}`} />
        </button>
      </form>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map(([label, value, hint]) => (
          <div key={label} className="card p-4">
            <p className="text-xs text-ink-2">{label}</p>
            <p className="text-xl font-bold">{value}</p>
            {hint && <p className="text-xs text-ink-3">{hint}</p>}
          </div>
        ))}
      </div>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Retiros solicitados</h2>
        {pending.length === 0 && <p className="card p-5 text-center text-sm text-ink-2">No hay retiros pendientes.</p>}
        {pending.map((w) => (
          <div key={w.id} className="card space-y-2 p-4 text-sm">
            <div className="flex flex-wrap justify-between gap-2">
              <p>
                <span className="font-semibold">@{w.user.username}</span>{" "}
                <span className="text-ink-2">· {w.user.email}{w.user.phone ? ` · ${w.user.phone}` : ""}</span>
              </p>
              <p className="text-lg font-bold">{formatBs(w.amount)}</p>
            </div>
            <p className="rounded-lg bg-subtle px-3 py-2">Pagar a: {w.payout}</p>
            <div className="flex flex-wrap items-center gap-2">
              <form action={payWithdrawal.bind(null, w.id)}><button className="btn !py-1.5">Marcar como pagado</button></form>
              <form action={rejectWithdrawal.bind(null, w.id)} className="flex gap-1">
                <input name="reason" className="input !py-1.5" placeholder="Motivo (el saldo vuelve al autor)" />
                <button className="btn-danger">Rechazar</button>
              </form>
            </div>
          </div>
        ))}
        {recent.length > 0 && (
          <p className="text-xs text-ink-2">
            Últimos: {recent.map((w) => `@${w.user.username} ${formatBs(w.amount)} (${w.status === "PAID" ? "pagado" : "rechazado"})`).join(" · ")}
          </p>
        )}
      </section>

      <SettingsForm
        authorPercent={settings.authorPercent}
        minWithdrawal={settings.minWithdrawal}
      />

      <section className="card space-y-3 p-5 text-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">IA: créditos y planes</h2>
          <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${settings.aiSalesEnabled ? "bg-good-soft text-good-ink" : "bg-subtle text-ink-2"}`}>
            {settings.aiSalesEnabled ? "Venta activada" : "Venta desactivada"}
          </span>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-lg bg-subtle p-3"><p className="text-xs text-ink-2">Ingresos por IA</p><p className="text-lg font-bold">{formatBs(aiRev._sum.amount ?? 0)}</p><p className="text-xs text-ink-3">100% para la plataforma</p></div>
          <div className="rounded-lg bg-subtle p-3"><p className="text-xs text-ink-2">Pedidos confirmados</p><p className="text-lg font-bold">{aiRev._count}</p></div>
          <div className="rounded-lg bg-subtle p-3"><p className="text-xs text-ink-2">Por verificar</p><p className="text-lg font-bold">{aiPendingCount}</p></div>
        </div>
        <p className="text-ink-2">Los estudiantes compran créditos sueltos o un plan con más consultas por día, pagando por QR como los apuntes. Tú confirmas el pago en <Link href="/admin/pagos" className="font-medium text-brand-ink hover:underline">Pagos</Link> y configuras los precios, el interruptor y los motores en <Link href="/admin/ia" className="font-medium text-brand-ink hover:underline">Admin → IA</Link>.</p>
      </section>
    </div>
  );
}
