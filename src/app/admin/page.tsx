import Link from "next/link";
import bcrypt from "bcryptjs";
import { MessageSquarePlus, AlertTriangle, ArrowUpRight, CalendarClock, CheckCircle2, Download, Eye, FileClock, Flag, Lightbulb, Users, type LucideIcon } from "lucide-react";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { Alert } from "@/components/Alert";
import { BarSpark, Donut } from "@/components/AdminCharts";

const DAY = 86_400_000;

// bcrypt es lento a propósito (~0,3 s): se recuerda el resultado para el mismo hash y no se repite en cada visita
const defaultPwCache = new Map<string, boolean>();
async function usesDefaultPassword(hash: string) {
  const hit = defaultPwCache.get(hash);
  if (hit !== undefined) return hit;
  const res = await bcrypt.compare("Admin12345", hash);
  defaultPwCache.set(hash, res);
  return res;
}

function Kpi({ icon: Icon, label, value, hint, href, hue, alert }: { icon: LucideIcon; label: string; value: number; hint: string; href?: string; hue: number; alert?: boolean }) {
  const body = (
    <div style={{ ["--h" as string]: hue }} className={`tone card lift group relative h-full p-4 ${alert ? "tone-ring" : ""}`}>
      <div className="flex items-start justify-between">
        <span className={`flex size-10 items-center justify-center rounded-xl ${alert ? "tone-solid" : "tone-soft"}`}>
          <Icon className="size-5" aria-hidden />
        </span>
        {href && <ArrowUpRight className="size-4 text-ink-3 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-ink" aria-hidden />}
      </div>
      <p className="mt-3 text-3xl font-extrabold tracking-tight">{value.toLocaleString("es-BO")}</p>
      <p className="text-sm font-medium">{label}</p>
      <p className="mt-0.5 text-xs text-ink-2">{hint}</p>
    </div>
  );
  return href ? (
    <Link href={href} className="block">
      {body}
    </Link>
  ) : (
    body
  );
}

function TopList({ title, rows, unit, hue }: { title: string; rows: { id: string; title: string; n: number }[]; unit: string; hue: number }) {
  const max = Math.max(1, ...rows.map((r) => r.n));
  return (
    <section style={{ ["--h" as string]: hue }} className="tone card p-4">
      <h2 className="mb-3 font-semibold">{title}</h2>
      <ol className="space-y-2.5 text-sm">
        {rows.map((r, i) => (
          <li key={r.id}>
            <Link href={`/apuntes/${r.id}`} className="group block rounded-lg px-2 py-1.5 transition-colors hover:bg-hover">
              <span className="flex justify-between gap-2">
                <span className="truncate font-medium group-hover:underline">
                  <span className="mr-2 text-ink-3">{i + 1}</span>
                  {r.title}
                </span>
                <span className="shrink-0 text-ink-2">
                  {r.n} {unit}
                </span>
              </span>
              <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-subtle">
                <span className="tone-solid block h-full rounded-full transition-[width]" style={{ width: `${(r.n / max) * 100}%` }} />
              </span>
            </Link>
          </li>
        ))}
        {rows.length === 0 && <li className="text-ink-2">Sin datos todavía</li>}
      </ol>
    </section>
  );
}

export default async function AdminHome() {
  const me = await getCurrentUser();
  const row = me?.role === "ADMIN" ? await db.user.findUnique({ where: { id: me.id }, select: { password: true } }) : null;
  const defaultPassword = row ? await usesDefaultPassword(row.password) : false;

  const since = new Date();
  since.setDate(since.getDate() - 13);
  since.setHours(0, 0, 0, 0);
  const [users, pending, approved, rejected, reports, pendingExams, sums, topViewed, topDownloaded, suggestions, recentNotes, recentUsers, newFeedback] = await Promise.all([
    db.user.count(),
    db.note.count({ where: { status: "PENDING" } }),
    db.note.count({ where: { status: "APPROVED" } }),
    db.note.count({ where: { status: "REJECTED" } }),
    db.report.count({ where: { resolved: false } }),
    db.examEvent.count({ where: { status: "PENDING" } }),
    db.note.aggregate({ _sum: { views: true, downloads: true } }),
    db.note.findMany({ where: { status: "APPROVED" }, orderBy: { views: "desc" }, take: 5, select: { id: true, title: true, views: true } }),
    db.note.findMany({ where: { status: "APPROVED" }, orderBy: { downloads: "desc" }, take: 5, select: { id: true, title: true, downloads: true } }),
    db.subject.count({ where: { approved: false } }),
    db.note.findMany({ where: { createdAt: { gte: since } }, select: { createdAt: true } }),
    db.user.findMany({ where: { createdAt: { gte: since } }, select: { createdAt: true } }),
    db.feedback.count({ where: { status: "NEW" } }),
  ]);

  // Serie de 14 días
  const days = Array.from({ length: 14 }, (_, i) => new Date(since.getTime() + i * DAY));
  const labels = days.map((d) => d.toLocaleDateString("es-BO", { day: "numeric", month: "short" }));
  const series = (rows: { createdAt: Date }[]) => days.map((d) => rows.filter((r) => r.createdAt >= d && r.createdAt < new Date(d.getTime() + DAY)).length);

  const todo = pending + reports + pendingExams + suggestions + newFeedback;
  const parts = [
    pending && `${pending} apunte${pending === 1 ? "" : "s"} por revisar`,
    reports && `${reports} reporte${reports === 1 ? "" : "s"}`,
    pendingExams && `${pendingExams} examen${pendingExams === 1 ? "" : "es"}`,
    newFeedback && `${newFeedback} sugerencia${newFeedback === 1 ? "" : "s"} nueva${newFeedback === 1 ? "" : "s"}`,
    suggestions && `${suggestions} materia${suggestions === 1 ? "" : "s"} sugerida${suggestions === 1 ? "" : "s"}`,
  ].filter(Boolean);

  return (
    <div className="space-y-6">
      <h1 className="sr-only">Resumen del panel</h1>
      {defaultPassword && <Alert error="Sigues usando la contraseña inicial del administrador. Cámbiala ya en Mi perfil → Seguridad." />}

      {todo > 0 ? (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-warn/40 bg-warn-soft p-4 text-warn-ink">
          <AlertTriangle className="size-5 shrink-0" aria-hidden />
          <p className="min-w-0 flex-1 text-sm font-medium">
            Tienes {todo} {todo === 1 ? "tarea pendiente" : "tareas pendientes"}: {parts.join(" · ")}.
          </p>
        </div>
      ) : (
        <div className="flex items-center gap-3 rounded-2xl border border-good/30 bg-good-soft p-4 text-good-ink">
          <CheckCircle2 className="size-5" aria-hidden /> <p className="text-sm font-medium">Todo al día: no hay nada pendiente.</p>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi icon={FileClock} label="Por revisar" value={pending} hint="Apuntes esperando moderación" href="/admin/apuntes?estado=PENDING" hue={75} alert={pending > 0} />
        <Kpi icon={Flag} label="Reportes abiertos" value={reports} hint="Denuncias sin resolver" href="/admin/reportes" hue={25} alert={reports > 0} />
        <Kpi icon={CalendarClock} label="Exámenes por revisar" value={pendingExams} hint="Fechas sugeridas" href="/admin/examenes" hue={330} alert={pendingExams > 0} />
        <Kpi icon={Lightbulb} label="Materias sugeridas" value={suggestions} hint="Esperan tu aprobación" href="/admin/catalogo" hue={60} alert={suggestions > 0} />
        <Kpi icon={MessageSquarePlus} label="Sugerencias nuevas" value={newFeedback} hint="Ideas y errores sin leer" href="/admin/sugerencias" hue={95} alert={newFeedback > 0} />
        <Kpi icon={CheckCircle2} label="Publicados" value={approved} hint="Apuntes visibles" href="/admin/apuntes?estado=APPROVED" hue={150} />
        <Kpi icon={Users} label="Usuarios" value={users} hint="Cuentas registradas" href="/admin/usuarios" hue={200} />
        <Kpi icon={Eye} label="Vistas totales" value={sums._sum.views ?? 0} hint="Suma de todos los apuntes" hue={255} />
        <Kpi icon={Download} label="Descargas totales" value={sums._sum.downloads ?? 0} hint="Suma de todos los apuntes" hue={285} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <section className="card p-4">
          <h2 className="mb-3 font-semibold">Apuntes por estado</h2>
          <Donut
            slices={[
              { label: "Publicados", value: approved, hue: 150 },
              { label: "Pendientes", value: pending, hue: 75 },
              { label: "Rechazados", value: rejected, hue: 25 },
            ]}
          />
        </section>
        <section className="card p-4">
          <h2 className="mb-3 font-semibold">Apuntes subidos · 14 días</h2>
          <BarSpark data={series(recentNotes)} labels={labels} unit="apuntes" hue={255} />
        </section>
        <section className="card p-4">
          <h2 className="mb-3 font-semibold">Nuevos usuarios · 14 días</h2>
          <BarSpark data={series(recentUsers)} labels={labels} unit="usuarios" hue={175} />
        </section>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <TopList title="Más vistos" rows={topViewed.map((n) => ({ id: n.id, title: n.title, n: n.views }))} unit="vistas" hue={255} />
        <TopList title="Más descargados" rows={topDownloaded.map((n) => ({ id: n.id, title: n.title, n: n.downloads }))} unit="descargas" hue={285} />
      </div>
    </div>
  );
}
