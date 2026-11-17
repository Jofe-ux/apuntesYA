import Link from "next/link";
import { CalendarDays, Trash2 } from "lucide-react";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { getCatalogTree } from "@/lib/queries";
import { deleteExam } from "@/actions/community";
import { ExamForm } from "@/components/community-forms";
import { EmptyState, PageHeader } from "@/components/ui";

export const metadata = { title: "Calendario de exámenes" };

const DAY = 86_400_000;

export default async function Calendar({ searchParams }: PageProps<"/calendario">) {
  const sp = await searchParams;
  const me = await getCurrentUser();
  const staff = me?.role === "ADMIN" || me?.role === "MODERATOR";
  const universityId = typeof sp.universityId === "string" ? sp.universityId : "";

  const startOfToday = new Date();
  startOfToday.setUTCHours(0, 0, 0, 0);

  const [tree, exams] = await Promise.all([
    getCatalogTree(),
    db.examEvent.findMany({
      where: {
        date: { gte: new Date(startOfToday.getTime() - DAY) },
        ...(universityId && { universityId }),
        // Público: solo aprobados. Cada quien ve además los suyos en revisión.
        OR: [{ status: "APPROVED" }, ...(me ? [{ createdById: me.id }] : [])],
      },
      orderBy: { date: "asc" },
      take: 200,
      include: {
        university: { select: { shortName: true, name: true } },
        subject: { select: { name: true } },
        createdBy: { select: { username: true } },
      },
    }),
  ]);

  // Agrupa por mes ("noviembre de 2026")
  const groups = new Map<string, typeof exams>();
  for (const e of exams) {
    const key = e.date.toLocaleDateString("es-BO", { month: "long", year: "numeric", timeZone: "UTC" });
    groups.set(key, [...(groups.get(key) ?? []), e]);
  }

  const daysLeft = (d: Date) => Math.round((Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - startOfToday.getTime()) / DAY);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title="Calendario de exámenes"
        description="Fechas de parciales y finales que agregan los estudiantes de cada universidad. Revisa que sean correctas con tu docente."
      />

      {me ? (
        <ExamForm tree={tree} />
      ) : (
        <div className="card flex flex-wrap items-center justify-between gap-3 p-4">
          <p className="text-sm text-ink-2">Ingresa para agregar un examen.</p>
          <Link href="/login" className="btn">Ingresar</Link>
        </div>
      )}

      <form className="flex flex-wrap items-center gap-2" action="/calendario">
        <label htmlFor="cal-uni" className="text-sm text-ink-2">Universidad</label>
        <select id="cal-uni" name="universityId" defaultValue={universityId} className="input !w-auto min-w-56">
          <option value="">Todas</option>
          {tree.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
        </select>
        <button className="btn-ghost">Filtrar</button>
      </form>

      {exams.length === 0 ? (
        <EmptyState icon={CalendarDays} title="No hay exámenes próximos">
          Agrega el siguiente para que tus compañeros no lo olviden.
        </EmptyState>
      ) : (
        [...groups.entries()].map(([month, list]) => (
          <section key={month}>
            <h2 className="mb-2 text-sm font-semibold capitalize text-ink-2">{month}</h2>
            <ul className="card divide-y divide-line">
              {list.map((e) => {
                const left = daysLeft(e.date);
                const soon = left >= 0 && left <= 7;
                const mine = e.createdById === me?.id;
                return (
                  <li key={e.id} className="flex items-center gap-4 px-4 py-3">
                    <div className={`flex w-14 shrink-0 flex-col items-center rounded-lg py-1.5 ${soon ? "bg-warn-soft text-warn-ink" : "bg-subtle text-ink"}`}>
                      <span className="text-xl font-bold leading-none">{e.date.getUTCDate()}</span>
                      <span className="text-[11px] font-medium uppercase">
                        {e.date.toLocaleDateString("es-BO", { month: "short", timeZone: "UTC" })}
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium leading-snug">
                        {e.title}
                        {e.status === "PENDING" && (
                          <span className="ml-2 rounded-full bg-warn-soft px-2 py-0.5 align-middle text-xs font-medium text-warn-ink">En revisión</span>
                        )}
                      </p>
                      <p className="text-xs text-ink-2">
                        {[e.subject?.name, e.university.shortName ?? e.university.name].filter(Boolean).join(" · ")} · agregado por @{e.createdBy.username}
                      </p>
                    </div>
                    <span className={`shrink-0 text-xs font-medium ${soon ? "text-warn-ink" : "text-ink-3"}`}>
                      {left <= 0 ? (left === 0 ? "Hoy" : "Ayer") : left === 1 ? "Mañana" : `En ${left} días`}
                    </span>
                    {(mine || staff) && (
                      <form action={deleteExam.bind(null, e.id)}>
                        <button className="rounded p-1.5 text-ink-3 hover:bg-hover hover:text-bad-ink" aria-label={`Eliminar ${e.title}`}>
                          <Trash2 className="size-4" aria-hidden />
                        </button>
                      </form>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}
