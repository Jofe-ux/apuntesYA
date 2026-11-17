import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { PROVIDER_IDS, isProvider, providerInfo } from "@/lib/ai";
import { startOfBoliviaDay } from "@/lib/ai-quota";
import { formatBs } from "@/lib/money";
import { deleteAiItem, savePack, savePlan, saveAiProviders, seedAiCatalog, setAiSales, toggleAiItem } from "@/actions/aistore";

export const metadata = { title: "IA" };

/** Inicio del día de Google (medianoche de California): cuando se reinicia el cupo diario de Gemini. */
function startOfPacificDay() {
  const now = new Date();
  const pt = new Date(now.toLocaleString("en-US", { timeZone: "America/Los_Angeles" }));
  const offset = now.getTime() - pt.getTime();
  pt.setHours(0, 0, 0, 0);
  return new Date(pt.getTime() + offset);
}

const LINKS: Record<string, { label: string; url: string }> = {
  gemini: { label: "Ver mi cupo real en Google AI Studio", url: "https://aistudio.google.com/usage" },
  groq: { label: "Ver mi cupo real en Groq", url: "https://console.groq.com/settings/limits" },
  deepseek: { label: "Ver mi saldo en DeepSeek", url: "https://platform.deepseek.com/usage" },
};

export default async function AdminAi() {
  await requireAdmin();
  const settings = await getSettings();
  const today = startOfBoliviaDay();
  const week = new Date(today.getTime() - 6 * 86_400_000); // hoy + 6 días anteriores
  const [todayCount, weekCount, byProvider, cached, packs, plans, topToday, revenue, dayByProvider] = await Promise.all([
    db.aiUsage.count({ where: { createdAt: { gte: today } } }),
    db.aiUsage.count({ where: { createdAt: { gte: week } } }),
    db.aiUsage.groupBy({ by: ["provider"], _count: { _all: true }, _sum: { promptTokens: true, completionTokens: true } }),
    db.aiResult.count(),
    db.aiPack.findMany({ orderBy: [{ position: "asc" }, { price: "asc" }] }),
    db.aiPlan.findMany({ orderBy: [{ position: "asc" }, { price: "asc" }] }),
    db.aiUsage.groupBy({ by: ["userId"], where: { createdAt: { gte: today } }, _count: { _all: true }, orderBy: { _count: { userId: "desc" } }, take: 5 }),
    db.aiOrder.aggregate({ where: { status: "PAID" }, _sum: { amount: true }, _count: true }),
    db.aiUsage.groupBy({ by: ["provider"], where: { createdAt: { gte: startOfPacificDay() } }, _count: { _all: true } }),
  ]);
  const users = await db.user.findMany({ where: { id: { in: topToday.map((t) => t.userId) } }, select: { id: true, username: true } });
  const enabled = { gemini: settings.aiGemini, deepseek: settings.aiDeepseek, groq: settings.aiGroq };
  const total = byProvider.reduce((a, b) => a + b._count._all, 0);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Inteligencia artificial</h1>

      {/* ---------- Proveedores y cupo ---------- */}
      <form action={saveAiProviders} className="card space-y-4 p-5">
        <h2 className="font-semibold">Ajustes</h2>
        <label className="flex items-start gap-3">
          <input type="checkbox" name="aiEnabled" defaultChecked={settings.aiEnabled} className="mt-1 size-4" />
          <span>
            <span className="block text-sm font-medium">IA activada</span>
            <span className="block text-xs text-ink-2">Si la apagas, el panel “Estudia con IA” desaparece de los apuntes.</span>
          </span>
        </label>

        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">Motores disponibles para los estudiantes</legend>
          <p className="text-xs text-ink-2">El estudiante elige entre los que actives (y tengan clave en las variables de entorno). Si el elegido falla o se queda sin cupo, el sistema prueba solo con otro de esta lista.</p>
          {PROVIDER_IDS.map((id) => {
            const info = providerInfo(id);
            const key = id === "gemini" ? "aiGemini" : id === "groq" ? "aiGroq" : "aiDeepseek";
            return (
              <div key={id} className="flex flex-wrap items-center gap-3 rounded-lg border border-line p-3">
                <label className="flex flex-1 items-center gap-3">
                  <input type="checkbox" name={key} defaultChecked={enabled[id]} className="size-4" />
                  <span>
                    <span className="block text-sm font-medium">{info.label}</span>
                    <span className="block text-xs text-ink-2">Modelo: {info.model} · {info.where}</span>
                  </span>
                </label>
                <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${info.configured ? "bg-good-soft text-good-ink" : "bg-bad-soft text-bad-ink"}`}>
                  {info.configured ? "Clave configurada" : `Falta ${id.toUpperCase()}_API_KEY`}
                </span>
                <label className="flex items-center gap-1.5 text-xs text-ink-2">
                  <input type="radio" name="aiDefault" value={id} defaultChecked={settings.aiDefault === id} /> Preseleccionado
                </label>
              </div>
            );
          })}
        </fieldset>

        <div>
          <label className="label" htmlFor="aiDailyFree">Consultas gratis por usuario y día</label>
          <input id="aiDailyFree" name="aiDailyFree" type="number" min={0} max={100} defaultValue={settings.aiDailyFree} className="input !w-28" />
          <p className="mt-1 text-xs text-ink-2">Se renuevan a medianoche (hora de Bolivia) y son compartidas entre ambos motores.</p>
        </div>
        <button className="btn">Guardar</button>
      </form>

      {/* ---------- Venta de créditos y planes ---------- */}
      {!settings.aiSalesEnabled && packs.length + plans.length > 0 && (
        <p className="rounded-xl border border-warn/40 bg-warn-soft px-4 py-3 text-sm font-medium text-warn-ink">
          Ya tienes planes y paquetes creados, pero la venta está <strong>desactivada</strong>: por eso los estudiantes no los ven ni en la portada ni en “IA y créditos”. Activa el interruptor de abajo para mostrarlos.
        </p>
      )}
      {settings.aiSalesEnabled && !settings.hasPayment && (
        <p className="rounded-xl border border-bad/40 bg-bad-soft px-4 py-3 text-sm font-medium text-bad-ink">
          La venta está activa pero no hay ningún método de pago listo: configúralo en Admin → Cobros o nadie podrá comprar.
        </p>
      )}

      <form action={setAiSales.bind(null, !settings.aiSalesEnabled)} className="card flex items-center justify-between gap-4 p-5">
        <div className="min-w-0">
          <h2 className="font-semibold">Venta de créditos y planes</h2>
          <p className="mt-0.5 max-w-xl text-sm text-ink-2">
            {settings.aiSalesEnabled
              ? "Activada: los estudiantes pueden comprar créditos y planes por QR desde “IA y créditos”. Tú confirmas cada pago en Pagos."
              : "Desactivada: la IA es gratis dentro del cupo diario y no se muestran precios."}
          </p>
        </div>
        <button
          role="switch"
          aria-checked={settings.aiSalesEnabled}
          aria-label="Activar o desactivar la venta de créditos y planes de IA"
          className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${settings.aiSalesEnabled ? "bg-brand" : "bg-line-strong"}`}
        >
          <span className={`absolute left-0.5 top-0.5 size-6 rounded-full bg-white shadow transition-transform ${settings.aiSalesEnabled ? "translate-x-5" : ""}`} />
        </button>
      </form>

      {/* ---------- Catálogo ---------- */}
      <section className="card space-y-5 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">Planes y créditos a la venta</h2>
          {packs.length === 0 && plans.length === 0 && (
            <form action={seedAiCatalog}><button className="btn-ghost">Cargar ejemplos</button></form>
          )}
        </div>
        <p className="text-xs text-ink-2">
          Los planes son prepagados: dan un cupo diario mayor durante N días y no se renuevan solos. Ajusta los precios a lo que te cuesta cada consulta.
        </p>

        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-3">
            <h3 className="text-sm font-semibold">Planes</h3>
            <ul className="divide-y divide-line text-sm">
              {plans.length === 0 && <li className="py-2 text-ink-2">Sin planes.</li>}
              {plans.map((p) => (
                <li key={p.id} className="flex flex-wrap items-center gap-2 py-2">
                  <span className={`min-w-0 flex-1 ${p.active ? "" : "text-ink-3 line-through"}`}>
                    <strong>{p.name}</strong> · {p.dailyLimit}/día · {p.days} días · {formatBs(p.price)}
                  </span>
                  <form action={toggleAiItem.bind(null, "plan", p.id)}><button className="btn-ghost !min-h-8 !px-2.5 !py-1 text-xs">{p.active ? "Ocultar" : "Mostrar"}</button></form>
                  <form action={deleteAiItem.bind(null, "plan", p.id)}><button className="btn-danger">Borrar</button></form>
                </li>
              ))}
            </ul>
            <form action={savePlan} className="grid grid-cols-2 gap-2 rounded-lg bg-subtle p-3 sm:grid-cols-4">
              <input name="name" className="input col-span-2 sm:col-span-4" placeholder="Nombre del plan" required maxLength={60} />
              <input name="dailyLimit" type="number" min={1} max={1000} className="input" placeholder="Por día" required />
              <input name="days" type="number" min={1} max={365} className="input" placeholder="Días" required />
              <input name="price" className="input" placeholder="Precio Bs" required inputMode="decimal" />
              <button className="btn">Agregar</button>
            </form>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold">Paquetes de créditos</h3>
            <ul className="divide-y divide-line text-sm">
              {packs.length === 0 && <li className="py-2 text-ink-2">Sin paquetes.</li>}
              {packs.map((p) => (
                <li key={p.id} className="flex flex-wrap items-center gap-2 py-2">
                  <span className={`min-w-0 flex-1 ${p.active ? "" : "text-ink-3 line-through"}`}>
                    <strong>{p.name}</strong> · {p.credits} consultas · {formatBs(p.price)}
                  </span>
                  <form action={toggleAiItem.bind(null, "pack", p.id)}><button className="btn-ghost !min-h-8 !px-2.5 !py-1 text-xs">{p.active ? "Ocultar" : "Mostrar"}</button></form>
                  <form action={deleteAiItem.bind(null, "pack", p.id)}><button className="btn-danger">Borrar</button></form>
                </li>
              ))}
            </ul>
            <form action={savePack} className="grid grid-cols-3 gap-2 rounded-lg bg-subtle p-3">
              <input name="name" className="input col-span-3" placeholder="Nombre del paquete" required maxLength={60} />
              <input name="credits" type="number" min={1} max={100000} className="input" placeholder="Consultas" required />
              <input name="price" className="input" placeholder="Precio Bs" required inputMode="decimal" />
              <button className="btn">Agregar</button>
            </form>
          </div>
        </div>
      </section>

      {/* ---------- Consumo ---------- */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          ["Consultas hoy", todayCount],
          ["Últimos 7 días", weekCount],
          ["Consultas totales", total],
          ["Resultados en caché", cached],
        ].map(([label, v]) => (
          <div key={label as string} className="card p-4">
            <p className="text-xs text-ink-2">{label}</p>
            <p className="text-2xl font-bold">{v}</p>
          </div>
        ))}
      </div>

      {/* ---------- Cupo diario de cada motor ---------- */}
      <section className="card space-y-4 p-5">
        <div>
          <h2 className="font-semibold">Cupo de los motores hoy</h2>
          <p className="text-xs text-ink-2">
            Google no ofrece una forma automática de saber cuánto cupo gratis te queda; aquí ves cuántas consultas hizo tu web hoy (desde la medianoche de California, cuando Gemini reinicia su cupo).
            Para ver una barra de avance, define en las variables de entorno el límite que te muestra cada proveedor, por ejemplo <code>GEMINI_DAILY_LIMIT=500</code>.
          </p>
        </div>
        <ul className="grid gap-3 sm:grid-cols-3">
          {PROVIDER_IDS.map((id) => {
            const info = providerInfo(id);
            const used = dayByProvider.find((d) => d.provider === id)?._count._all ?? 0;
            const limit = Number(process.env[`${id.toUpperCase()}_DAILY_LIMIT`]) || 0;
            const pct = limit ? Math.min(100, Math.round((used / limit) * 100)) : 0;
            return (
              <li key={id} className="rounded-xl border border-line p-3">
                <p className="text-sm font-semibold">{info.label}</p>
                <p className="mt-1 text-2xl font-extrabold">{used}{limit ? <span className="text-sm font-medium text-ink-2"> / {limit}</span> : null}</p>
                <p className="text-xs text-ink-2">consultas hoy</p>
                {limit > 0 && (
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-subtle" role="progressbar" aria-valuenow={used} aria-valuemin={0} aria-valuemax={limit}>
                    <div className={`h-full rounded-full ${pct >= 90 ? "bg-bad" : pct >= 70 ? "bg-warn" : "bg-good"}`} style={{ width: `${pct}%` }} />
                  </div>
                )}
                <a href={LINKS[id].url} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-xs font-medium text-brand-ink hover:underline">{LINKS[id].label} ↗</a>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="card space-y-2 p-5 text-sm">
        <h2 className="mb-1 font-semibold">Consumo por motor</h2>
        {byProvider.length === 0 && <p className="text-ink-2">Todavía no hay consultas.</p>}
        {byProvider.map((b) => (
          <p key={b.provider}>
            <strong>{providerInfo(isProvider(b.provider) ? b.provider : "gemini").label}</strong>: {b._count._all} consultas ·{" "}
            {(b._sum.promptTokens ?? 0).toLocaleString("es-BO")} tokens de entrada · {(b._sum.completionTokens ?? 0).toLocaleString("es-BO")} de salida
          </p>
        ))}
        <p className="text-xs text-ink-3">Revisa el saldo real en el panel de cada proveedor. Los resultados en caché se sirven sin gastar tokens.</p>
        <p className="border-t border-line pt-2">Ingresos por créditos y planes: <strong>{formatBs(revenue._sum.amount ?? 0)}</strong> ({revenue._count} pedidos confirmados)</p>
      </section>

      {topToday.length > 0 && (
        <section className="card p-5">
          <h2 className="mb-2 font-semibold">Quién más usó la IA hoy</h2>
          <ul className="divide-y divide-line text-sm">
            {topToday.map((t) => (
              <li key={t.userId} className="flex justify-between py-1.5">
                <span>@{users.find((u) => u.id === t.userId)?.username ?? "—"}</span>
                <span className="text-ink-2">{t._count._all} consultas</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
