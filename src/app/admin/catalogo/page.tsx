import { BookOpen, Building2, ChevronDown, GraduationCap, Landmark, Layers, Plus, X } from "lucide-react";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { addCareer, addFaculty, addSubject, addUniversity, deleteCatalogItem } from "@/actions/admin";
import { Tabs } from "@/components/Tabs";

type Level = "university" | "faculty" | "career" | "subject";

function Del({ level, id, label }: { level: Level; id: string; label: string }) {
  return (
    <form action={deleteCatalogItem.bind(null, level, id)} className="inline-flex">
      <button
        className="inline-flex size-6 items-center justify-center rounded-md text-ink-3 transition-colors hover:bg-bad-soft hover:text-bad-ink"
        title="Borrar (solo si no tiene apuntes)"
        aria-label={`Borrar ${label}`}
      >
        <X className="size-3.5" aria-hidden />
      </button>
    </form>
  );
}
const Suggested = ({ ok }: { ok: boolean }) =>
  ok ? null : <span className="rounded-full bg-warn-soft px-2 py-0.5 text-[11px] font-semibold text-warn-ink">sugerido</span>;

function Count({ n, label }: { n: number; label: string }) {
  return (
    <span className="rounded-full bg-subtle px-2 py-0.5 text-xs font-medium text-ink-2">
      {n} {label}
    </span>
  );
}

export default async function Catalog() {
  await requireAdmin();
  const unis = await db.university.findMany({
    orderBy: { name: "asc" },
    include: {
      faculties: {
        orderBy: { name: "asc" },
        include: { careers: { orderBy: { name: "asc" }, include: { subjects: { orderBy: [{ semester: "asc" }, { name: "asc" }] } } } },
      },
    },
  });
  const faculties = unis.flatMap((u) => u.faculties.map((f) => ({ id: f.id, name: `${u.shortName ?? u.name} › ${f.name}` })));
  const careers = unis.flatMap((u) => u.faculties.flatMap((f) => f.careers.map((c) => ({ id: c.id, name: `${u.shortName ?? u.name} › ${f.name} › ${c.name}` }))));

  const nFac = faculties.length;
  const nCar = careers.length;
  const nSub = unis.reduce((a, u) => a + u.faculties.reduce((b, f) => b + f.careers.reduce((c, k) => c + k.subjects.length, 0), 0), 0);
  const nSug =
    unis.filter((u) => !u.approved).length +
    unis.reduce((a, u) => a + u.faculties.filter((f) => !f.approved).length + u.faculties.reduce((b, f) => b + f.careers.filter((c) => !c.approved).length + f.careers.reduce((c, k) => c + k.subjects.filter((s) => !s.approved).length, 0), 0), 0);

  const stats: [string, number, typeof Landmark, number][] = [
    ["Universidades", unis.length, Landmark, 60],
    ["Facultades", nFac, Building2, 35],
    ["Carreras", nCar, GraduationCap, 150],
    ["Materias", nSub, BookOpen, 255],
  ];

  const addForms = [
    {
      id: "uni",
      label: "Universidad",
      icon: <Landmark className="size-4" aria-hidden />,
      content: (
        <form action={addUniversity} className="grid gap-2 sm:grid-cols-[2fr_1fr_1fr_auto]">
          <input name="name" className="input" placeholder="Nombre completo" required />
          <input name="shortName" className="input" placeholder="Sigla (UPSA)" />
          <input name="city" className="input" placeholder="Ciudad" />
          <button className="btn"><Plus className="size-4" aria-hidden /> Agregar</button>
        </form>
      ),
    },
    {
      id: "fac",
      label: "Facultad",
      icon: <Building2 className="size-4" aria-hidden />,
      content: (
        <form action={addFaculty} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
          <select name="universityId" className="input" required>
            <option value="">Universidad…</option>
            {unis.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
          </select>
          <input name="name" className="input" placeholder="Nombre de la facultad" required />
          <button className="btn"><Plus className="size-4" aria-hidden /> Agregar</button>
        </form>
      ),
    },
    {
      id: "car",
      label: "Carrera",
      icon: <GraduationCap className="size-4" aria-hidden />,
      content: (
        <form action={addCareer} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
          <select name="facultyId" className="input" required>
            <option value="">Facultad…</option>
            {faculties.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
          </select>
          <input name="name" className="input" placeholder="Nombre de la carrera" required />
          <button className="btn"><Plus className="size-4" aria-hidden /> Agregar</button>
        </form>
      ),
    },
    {
      id: "mat",
      label: "Materia",
      icon: <BookOpen className="size-4" aria-hidden />,
      content: (
        <form action={addSubject} className="grid gap-2 sm:grid-cols-[1fr_1fr_7rem_auto]">
          <select name="careerId" className="input" required>
            <option value="">Carrera…</option>
            {careers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <input name="name" className="input" placeholder="Nombre de la materia" required />
          <input name="semester" type="number" min={1} max={14} className="input" placeholder="Semestre" />
          <button className="btn"><Plus className="size-4" aria-hidden /> Agregar</button>
        </form>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <h1 className="sr-only">Catálogo académico</h1>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map(([label, n, Icon, hue]) => (
          <div key={label} style={{ ["--h" as string]: hue }} className="tone card lift flex items-center gap-3 p-4">
            <span className="tone-soft flex size-11 shrink-0 items-center justify-center rounded-xl"><Icon className="size-5" aria-hidden /></span>
            <span>
              <span className="block text-2xl font-extrabold leading-none">{n}</span>
              <span className="text-sm text-ink-2">{label}</span>
            </span>
          </div>
        ))}
      </div>
      {nSug > 0 && (
        <p className="rounded-xl border border-warn/40 bg-warn-soft px-4 py-2.5 text-sm font-medium text-warn-ink">
          Hay {nSug} {nSug === 1 ? "elemento sugerido" : "elementos sugeridos"} por estudiantes (marcados en amarillo). Se publican al aprobarlos desde su apunte.
        </p>
      )}

      <section className="card p-4 sm:p-5">
        <h2 className="mb-3 flex items-center gap-2 font-semibold"><Plus className="size-4" aria-hidden /> Agregar al catálogo</h2>
        <Tabs tabs={addForms} hue={60} />
      </section>

      <section className="space-y-3">
        <h2 className="flex items-center gap-2 font-semibold"><Layers className="size-4" aria-hidden /> Estructura actual</h2>
        {unis.length === 0 && <p className="card p-6 text-center text-ink-2">Todavía no hay universidades. Agrega la primera arriba.</p>}
        {unis.map((u) => {
          const carCount = u.faculties.reduce((a, f) => a + f.careers.length, 0);
          return (
            <details key={u.id} open={unis.length <= 2} style={{ ["--h" as string]: 60 }} className="tone card group overflow-hidden">
              <summary className="flex cursor-pointer list-none items-center gap-3 p-4 transition-colors hover:bg-hover">
                <span className="tone-solid flex size-11 shrink-0 items-center justify-center rounded-xl"><Landmark className="size-5" aria-hidden /></span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2 font-semibold">{u.name} <Suggested ok={u.approved} /></span>
                  <span className="mt-1 flex flex-wrap gap-1.5">
                    <Count n={u.faculties.length} label="facultades" />
                    <Count n={carCount} label="carreras" />
                  </span>
                </span>
                <Del level="university" id={u.id} label={u.name} />
                <ChevronDown className="size-5 text-ink-3 transition-transform group-open:rotate-180" aria-hidden />
              </summary>

              <div className="grid gap-3 border-t border-line p-4 lg:grid-cols-2">
                {u.faculties.length === 0 && <p className="text-sm text-ink-2">Sin facultades.</p>}
                {u.faculties.map((f) => (
                  <div key={f.id} style={{ ["--h" as string]: 255 }} className="tone rounded-xl border border-line bg-canvas p-3">
                    <div className="mb-2 flex items-center gap-2">
                      <span className="tone-soft flex size-8 shrink-0 items-center justify-center rounded-lg"><Building2 className="size-4" aria-hidden /></span>
                      <span className="min-w-0 flex-1 truncate text-sm font-semibold">{f.name}</span>
                      <Suggested ok={f.approved} />
                      <Del level="faculty" id={f.id} label={f.name} />
                    </div>
                    <div className="space-y-2">
                      {f.careers.length === 0 && <p className="text-xs text-ink-2">Sin carreras.</p>}
                      {f.careers.map((c) => (
                        <div key={c.id} style={{ ["--h" as string]: 150 }} className="tone rounded-lg border border-line bg-surface p-2.5">
                          <div className="flex items-center gap-2 text-sm font-medium">
                            <GraduationCap className="tone-text size-4 shrink-0" aria-hidden />
                            <span className="min-w-0 flex-1 truncate">{c.name}</span>
                            <Suggested ok={c.approved} />
                            <Del level="career" id={c.id} label={c.name} />
                          </div>
                          {c.subjects.length > 0 && (
                            <ul className="mt-2 flex flex-wrap gap-1.5">
                              {c.subjects.map((s) => (
                                <li key={s.id} className="group/chip inline-flex items-center gap-1 rounded-full border border-line bg-subtle py-0.5 pl-2.5 pr-1 text-xs transition-colors hover:border-line-strong hover:bg-hover">
                                  {s.semester ? <span className="tone-text font-bold">S{s.semester}</span> : null}
                                  {s.name}
                                  <Suggested ok={s.approved} />
                                  <Del level="subject" id={s.id} label={s.name} />
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </details>
          );
        })}
      </section>
    </div>
  );
}
