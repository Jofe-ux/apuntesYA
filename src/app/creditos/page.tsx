import Link from "next/link";
import { CalendarClock, Coins, Sparkles } from "lucide-react";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { getAiStatus } from "@/lib/ai-quota";
import { formatBs } from "@/lib/money";
import { PageHeader } from "@/components/ui";
import { timeAgo } from "@/lib/time";

export const metadata = { title: "IA y créditos" };

const STATUS: Record<string, { label: string; cls: string }> = {
  PENDING: { label: "En revisión", cls: "bg-warn-soft text-warn-ink" },
  PAID: { label: "Confirmado", cls: "bg-good-soft text-good-ink" },
  REJECTED: { label: "Rechazado", cls: "bg-bad-soft text-bad-ink" },
  REVOKED: { label: "Anulado", cls: "bg-bad-soft text-bad-ink" },
};

export default async function Credits() {
  const me = await requireUser();
  const settings = await getSettings();
  const [status, packs, plans, orders] = await Promise.all([
    getAiStatus(me.id),
    db.aiPack.findMany({ where: { active: true }, orderBy: [{ position: "asc" }, { price: "asc" }] }),
    db.aiPlan.findMany({ where: { active: true }, orderBy: [{ position: "asc" }, { price: "asc" }] }),
    db.aiOrder.findMany({ where: { userId: me.id }, orderBy: { createdAt: "desc" }, take: 10 }),
  ]);
  const used = status.dailyFree - status.freeLeft;
  const pct = status.dailyFree ? Math.min(100, Math.round((used / status.dailyFree) * 100)) : 100;
  const canBuy = settings.aiSalesEnabled && (packs.length > 0 || plans.length > 0);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader title="IA y créditos" description="Resúmenes, quiz y tarjetas de estudio con IA. Tienes un cupo gratis cada día." />

      <section className="card space-y-4 p-5" aria-labelledby="hoy">
        <h2 id="hoy" className="font-semibold">Tu cupo de hoy</h2>
        <div>
          <div className="mb-1 flex justify-between text-sm">
            <span><strong>{status.freeLeft}</strong> {status.freeLeft === 1 ? "disponible" : "disponibles"} de {status.dailyFree} {status.planUntil ? "(tu plan)" : "gratis"}</span>
            <span className="text-ink-2">{used} usadas</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-subtle" role="progressbar" aria-valuemin={0} aria-valuemax={status.dailyFree} aria-valuenow={used}>
            <div className="h-full rounded-full bg-brand transition-[width]" style={{ width: `${pct}%` }} />
          </div>
          <p className="mt-2 text-xs text-ink-2">Se renueva a medianoche (hora de Bolivia). Todos los motores comparten el mismo cupo, y un resultado que ya estaba generado no gasta consultas.</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex items-center gap-3 rounded-lg bg-subtle p-3">
            <Coins className="size-5 text-brand-ink" aria-hidden />
            <p className="text-sm"><strong>{status.credits}</strong> créditos<span className="block text-xs text-ink-2">Se usan cuando se acaba tu cupo del día; no vencen.</span></p>
          </div>
          <div className="flex items-center gap-3 rounded-lg bg-subtle p-3">
            <CalendarClock className="size-5 text-brand-ink" aria-hidden />
            <p className="text-sm">
              {status.planUntil ? (
                <><strong>Plan activo</strong> hasta el {new Date(status.planUntil).toLocaleDateString("es-BO", { day: "numeric", month: "long" })}</>
              ) : (
                <strong>Sin plan</strong>
              )}
              <span className="block text-xs text-ink-2">{status.planUntil ? `${status.dailyFree} consultas por día` : "Un plan sube tu cupo diario."}</span>
            </p>
          </div>
        </div>
      </section>

      {!settings.aiSalesEnabled ? (
        <p className="card p-5 text-sm text-ink-2">
          Por ahora toda la IA es gratis dentro de tu cupo diario. Cuando se habiliten los planes y créditos, aparecerán aquí.
        </p>
      ) : !canBuy ? (
        <p className="card p-5 text-sm text-ink-2">Aún no hay paquetes disponibles. Vuelve pronto.</p>
      ) : (
        <>
          {plans.length > 0 && (
            <section aria-labelledby="planes">
              <h2 id="planes" className="mb-1 text-lg font-semibold">Planes</h2>
              <p className="mb-3 text-sm text-ink-2">Más consultas por día durante un tiempo. Se paga una vez y no se renueva solo.</p>
              <div className="grid gap-4 sm:grid-cols-2">
                {plans.map((p) => (
                  <div key={p.id} className="card flex flex-col gap-3 p-5">
                    <div>
                      <h3 className="font-semibold">{p.name}</h3>
                      <p className="text-sm text-ink-2"><strong className="text-ink">{p.dailyLimit}</strong> consultas por día · {p.days} días</p>
                    </div>
                    <p className="mt-auto text-2xl font-bold">{formatBs(p.price)}</p>
                    <Link href={`/creditos/plan/${p.id}`} className="btn w-full">Comprar plan</Link>
                  </div>
                ))}
              </div>
            </section>
          )}
          {packs.length > 0 && (
            <section aria-labelledby="paquetes">
              <h2 id="paquetes" className="mb-1 text-lg font-semibold">Créditos</h2>
              <p className="mb-3 text-sm text-ink-2">Consultas sueltas que no vencen. Se usan cuando se acaba tu cupo del día.</p>
              <div className="grid gap-4 sm:grid-cols-3">
                {packs.map((p) => (
                  <div key={p.id} className="card flex flex-col gap-3 p-5">
                    <div>
                      <h3 className="font-semibold">{p.name}</h3>
                      <p className="text-sm text-ink-2">{formatBs(Math.round(p.price / p.credits))} por consulta</p>
                    </div>
                    <p className="mt-auto text-2xl font-bold">{formatBs(p.price)}</p>
                    <Link href={`/creditos/paquete/${p.id}`} className="btn-ghost w-full">Comprar</Link>
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}

      {orders.length > 0 && (
        <section className="card p-5">
          <h2 className="mb-2 flex items-center gap-2 font-semibold"><Sparkles className="size-4 text-brand-ink" aria-hidden /> Mis compras de IA</h2>
          <ul className="divide-y divide-line text-sm">
            {orders.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span className="min-w-0">
                  <span className="font-medium">{o.itemName}</span>
                  <span className="ml-2 text-xs text-ink-3">{timeAgo(o.createdAt)}</span>
                  {(o.status === "REJECTED" || o.status === "REVOKED") && o.rejectReason && <span className="block text-xs text-bad-ink">{o.rejectReason}</span>}
                </span>
                <span className="flex items-center gap-2">
                  <span className="text-ink-2">{formatBs(o.amount)}</span>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS[o.status].cls}`}>{STATUS[o.status].label}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
