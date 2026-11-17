import Link from "next/link";
import { CheckCircle2, Clock, FileText, Sparkles, Star, XCircle, type LucideIcon } from "lucide-react";
import { db } from "@/lib/db";
import { adminDeleteNote, approveNote, rejectNote, toggleFeatured } from "@/actions/admin";

const TABS: { key: string; label: string; icon: LucideIcon; hue: number }[] = [
  { key: "PENDING", label: "Pendientes", icon: Clock, hue: 75 },
  { key: "APPROVED", label: "Publicados", icon: CheckCircle2, hue: 150 },
  { key: "REJECTED", label: "Rechazados", icon: XCircle, hue: 25 },
];

export default async function AdminNotes({ searchParams }: PageProps<"/admin/apuntes">) {
  const sp = await searchParams;
  const estado = typeof sp.estado === "string" && TABS.some((t) => t.key === sp.estado) ? sp.estado : "PENDING";
  const tab = TABS.find((t) => t.key === estado)!;

  const [counts, notes] = await Promise.all([
    db.note.groupBy({ by: ["status"], _count: { _all: true } }),
    db.note.findMany({
      where: { status: estado },
      orderBy: { createdAt: "desc" },
      take: 100,
      include: {
        author: { select: { username: true } },
        university: { select: { name: true, shortName: true, approved: true } },
        faculty: { select: { name: true, approved: true } },
        career: { select: { name: true, approved: true } },
        subject: { select: { name: true, approved: true } },
        _count: { select: { files: true } },
      },
    }),
  ]);
  const count = (k: string) => counts.find((c) => c.status === k)?._count._all ?? 0;

  return (
    <div className="space-y-4">
      <h1 className="sr-only">Apuntes</h1>
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {TABS.map((t) => {
          const on = t.key === estado;
          const Icon = t.icon;
          return (
            <Link
              key={t.key}
              href={`/admin/apuntes?estado=${t.key}`}
              aria-current={on ? "page" : undefined}
              style={{ ["--h" as string]: t.hue }}
              className={`tone flex items-center gap-3 rounded-xl border p-3 transition-all hover:-translate-y-0.5 ${on ? "tone-soft tone-ring border-transparent shadow-card" : "border-line bg-surface hover:bg-hover"}`}
            >
              <span className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${on ? "tone-solid" : "tone-soft"}`}><Icon className="size-[18px]" aria-hidden /></span>
              <span className="min-w-0">
                <span className="block text-xl font-extrabold leading-none text-ink">{count(t.key)}</span>
                <span className="block truncate text-xs text-ink-2">{t.label}</span>
              </span>
            </Link>
          );
        })}
      </div>

      {notes.length === 0 && <p className="card p-8 text-center text-ink-2">No hay apuntes en este estado.</p>}
      <ul className="space-y-3">
        {notes.map((n) => {
          const suggested = [n.university, n.faculty, n.career, n.subject].some((x) => !x.approved);
          return (
            <li key={n.id} style={{ ["--h" as string]: tab.hue }} className="tone card lift flex gap-4 p-3 sm:p-4">
              <Link href={`/apuntes/${n.id}`} className="hidden size-24 shrink-0 overflow-hidden rounded-lg border border-line bg-white sm:block">
                {n.thumbnail ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={`/api/thumb/${n.id}`} alt="" loading="lazy" className="size-full object-cover object-top" />
                ) : (
                  <span className="flex size-full items-center justify-center text-ink-3"><FileText className="size-8" aria-hidden /></span>
                )}
              </Link>
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex flex-wrap items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <Link href={`/apuntes/${n.id}`} className="font-semibold hover:text-brand-ink hover:underline">{n.title}</Link>
                    <p className="text-xs text-ink-2">
                      @{n.author.username} · {n.university.shortName ?? n.university.name} › {n.faculty.name} › {n.career.name} › {n.subject.name}
                    </p>
                    <p className="text-xs text-ink-3">{n._count.files} archivo(s) · {n.views} vistas · {n.downloads} descargas · {n.createdAt.toLocaleDateString("es-BO")}</p>
                  </div>
                  {n.featured && <span className="inline-flex items-center gap-1 rounded-full bg-warn-soft px-2 py-0.5 text-xs font-semibold text-warn-ink"><Star className="size-3" aria-hidden /> Destacado</span>}
                </div>
                {suggested && (
                  <p className="flex items-start gap-1.5 rounded-lg bg-warn-soft px-2.5 py-1.5 text-xs text-warn-ink">
                    <Sparkles className="mt-0.5 size-3.5 shrink-0" aria-hidden /> Incluye universidad, facultad, carrera o materia sugerida por el estudiante; se aprobará junto con el apunte.
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-2">
                  {n.status !== "APPROVED" && (
                    <form action={approveNote.bind(null, n.id)}><button className="btn !min-h-8 !py-1">Aprobar</button></form>
                  )}
                  {n.status === "APPROVED" && (
                    <form action={toggleFeatured.bind(null, n.id)}>
                      <button className="btn-ghost !min-h-8 !py-1">{n.featured ? "Quitar destacado" : "Destacar"}</button>
                    </form>
                  )}
                  {n.status !== "REJECTED" && (
                    <form action={rejectNote.bind(null, n.id)} className="flex gap-1">
                      <input name="reason" className="input !py-1" placeholder="Motivo del rechazo" />
                      <button className="btn-danger">Rechazar</button>
                    </form>
                  )}
                  <form action={adminDeleteNote.bind(null, n.id)} className="ml-auto"><button className="btn-danger">Eliminar</button></form>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
