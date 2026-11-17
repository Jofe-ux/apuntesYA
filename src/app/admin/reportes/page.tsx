import Link from "next/link";
import { db } from "@/lib/db";
import { adminDeleteNote, resolveReport } from "@/actions/admin";

export default async function AdminReports() {
  const reports = await db.report.findMany({
    where: { resolved: false },
    orderBy: { createdAt: "desc" },
    include: { note: { select: { id: true, title: true } }, user: { select: { username: true } } },
  });
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Reportes abiertos</h1>
      {reports.length === 0 && <p className="card p-6 text-center text-ink-2">No hay reportes pendientes</p>}
      <ul className="space-y-3">
        {reports.map((r) => (
          <li key={r.id} className="card space-y-2 p-4 text-sm">
            <p>
              <Link href={`/apuntes/${r.note.id}`} className="font-semibold hover:text-brand-ink">{r.note.title}</Link>
              <span className="text-ink-2"> · reportado por @{r.user.username}</span>
            </p>
            <p className="text-ink">“{r.reason}”</p>
            <div className="flex gap-2">
              <form action={resolveReport.bind(null, r.id)}><button className="btn-ghost !py-1.5">Marcar resuelto</button></form>
              <form action={adminDeleteNote.bind(null, r.note.id)}><button className="btn-danger">Eliminar apunte</button></form>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
