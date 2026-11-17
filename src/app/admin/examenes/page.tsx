import { db } from "@/lib/db";
import { approveExam, rejectExam } from "@/actions/admin";

export default async function AdminExams() {
  const pending = await db.examEvent.findMany({
    where: { status: "PENDING" },
    orderBy: { createdAt: "asc" },
    include: {
      university: { select: { shortName: true, name: true } },
      subject: { select: { name: true } },
      createdBy: { select: { username: true } },
    },
  });
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Exámenes por revisar ({pending.length})</h1>
      <p className="text-sm text-ink-2">
        Los envían estudiantes que aún no tienen apuntes publicados. Aprueba solo fechas que puedas verificar con la universidad o el docente.
      </p>
      {pending.length === 0 && <p className="card p-6 text-center text-ink-2">No hay exámenes pendientes.</p>}
      <ul className="space-y-3">
        {pending.map((e) => (
          <li key={e.id} className="card flex flex-wrap items-center gap-3 p-4">
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{e.title}</p>
              <p className="text-xs text-ink-2">
                {e.date.toLocaleDateString("es-BO", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })} ·{" "}
                {[e.subject?.name, e.university.shortName ?? e.university.name].filter(Boolean).join(" · ")} · @{e.createdBy.username}
              </p>
            </div>
            <form action={approveExam.bind(null, e.id)}><button className="btn !py-1.5">Aprobar</button></form>
            <form action={rejectExam.bind(null, e.id)}><button className="btn-danger">Rechazar</button></form>
          </li>
        ))}
      </ul>
    </div>
  );
}
