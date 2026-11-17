import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { ChevronLeft, ChevronRight, SearchX, SlidersHorizontal, X } from "lucide-react";
import { db } from "@/lib/db";
import { cardSelect, getCatalogTree, type CatalogTree } from "@/lib/queries";
import { getSettings } from "@/lib/settings";
import { CascadeSelect } from "@/components/CascadeSelect";
import { EmptyState, NoteCard, PageHeader } from "@/components/ui";

export const metadata = { title: "Explorar apuntes" };

const PAGE_SIZE = 12;

const SORTS = {
  recientes: { label: "Más recientes", by: { createdAt: "desc" } },
  vistos: { label: "Más vistos", by: { views: "desc" } },
  descargados: { label: "Más descargados", by: { downloads: "desc" } },
} as const;

const FORMATS: Record<string, { label: string; where: Prisma.NoteFileWhereInput }> = {
  pdf: { label: "PDF", where: { mimeType: "application/pdf" } },
  imagen: { label: "Imagen", where: { mimeType: { startsWith: "image/" } } },
  word: { label: "Word", where: { mimeType: { contains: "word" } } },
  excel: { label: "Excel", where: { OR: [{ mimeType: { contains: "sheet" } }, { mimeType: { contains: "excel" } }] } },
  ppt: { label: "PowerPoint", where: { OR: [{ mimeType: { contains: "presentation" } }, { mimeType: { contains: "powerpoint" } }] } },
};

type Filters = {
  q: string;
  universityId: string;
  facultyId: string;
  careerId: string;
  subjectId: string;
  orden: keyof typeof SORTS;
  formato: string;
  precio: string;
};

function names(tree: CatalogTree, f: Filters) {
  const uni = tree.find((u) => u.id === f.universityId);
  const fac = uni?.faculties.find((x) => x.id === f.facultyId);
  const car = fac?.careers.find((x) => x.id === f.careerId);
  const sub = car?.subjects.find((x) => x.id === f.subjectId);
  return { uni: uni?.name, fac: fac?.name, car: car?.name, sub: sub?.name };
}

export default async function Explore({ searchParams }: PageProps<"/explorar">) {
  const sp = await searchParams;
  const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const f: Filters = {
    q: one("q").trim().slice(0, 100),
    universityId: one("universityId"),
    facultyId: one("facultyId"),
    careerId: one("careerId"),
    subjectId: one("subjectId"),
    orden: (one("orden") in SORTS ? one("orden") : "recientes") as keyof typeof SORTS,
    formato: one("formato") in FORMATS ? one("formato") : "",
    precio: one("precio") === "gratis" || one("precio") === "pago" ? one("precio") : "",
  };
  const page = Math.max(1, parseInt(one("pagina"), 10) || 1);
  const { salesEnabled } = await getSettings();

  const where: Prisma.NoteWhereInput = {
    status: "APPROVED",
    ...(f.universityId && { universityId: f.universityId }),
    ...(f.facultyId && { facultyId: f.facultyId }),
    ...(f.careerId && { careerId: f.careerId }),
    ...(f.subjectId && { subjectId: f.subjectId }),
    ...(f.formato && { files: { some: { position: 0, ...FORMATS[f.formato].where } } }),
    ...(salesEnabled && f.precio === "gratis" && { price: 0 }),
    ...(salesEnabled && f.precio === "pago" && { price: { gt: 0 } }),
    ...(f.q && {
      OR: [
        { title: { contains: f.q, mode: "insensitive" } },
        { description: { contains: f.q, mode: "insensitive" } },
        { subject: { name: { contains: f.q, mode: "insensitive" } } },
        { author: { username: { contains: f.q, mode: "insensitive" } } },
      ],
    }),
  };

  const [tree, total, notes] = await Promise.all([
    getCatalogTree(),
    db.note.count({ where }),
    db.note.findMany({
      where,
      orderBy: [SORTS[f.orden].by],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: cardSelect,
    }),
  ]);

  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const href = (over: Partial<Filters> & { pagina?: number }) => {
    const next = { ...f, ...over } as Record<string, string | number | undefined>;
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries(next)) if (v && !(k === "orden" && v === "recientes")) p.set(k, String(v));
    return `/explorar${p.size ? `?${p}` : ""}`;
  };

  const n = names(tree, f);
  const chips: { label: string; remove: string }[] = [
    ...(f.q ? [{ label: `“${f.q}”`, remove: href({ q: "", pagina: 1 }) }] : []),
    ...(n.uni ? [{ label: n.uni, remove: href({ universityId: "", facultyId: "", careerId: "", subjectId: "" }) }] : []),
    ...(n.fac ? [{ label: n.fac, remove: href({ facultyId: "", careerId: "", subjectId: "" }) }] : []),
    ...(n.car ? [{ label: n.car, remove: href({ careerId: "", subjectId: "" }) }] : []),
    ...(n.sub ? [{ label: n.sub, remove: href({ subjectId: "" }) }] : []),
    ...(f.formato ? [{ label: FORMATS[f.formato].label, remove: href({ formato: "" }) }] : []),
    ...(salesEnabled && f.precio ? [{ label: f.precio === "gratis" ? "Gratis" : "De pago", remove: href({ precio: "" }) }] : []),
  ];


  return (
    <div>
      <PageHeader title="Explorar apuntes" description="Filtra por universidad, facultad, carrera y materia hasta encontrar justo lo que necesitas." />

      <div className="grid gap-6 lg:grid-cols-[17rem_minmax(0,1fr)]">
        {/* Filtros: panel fijo en escritorio, desplegable en móvil */}
        <details className="card group lg:hidden">
          <summary className="flex list-none items-center gap-2 px-4 py-3 text-sm font-semibold [&::-webkit-details-marker]:hidden">
            <SlidersHorizontal className="size-4" aria-hidden /> Filtros
            {chips.length > 0 && <span className="rounded-full bg-brand px-2 text-xs text-on-brand">{chips.length}</span>}
          </summary>
          <div className="border-t border-line p-4"><FilterForm idp="m" f={f} tree={tree} salesEnabled={salesEnabled} /></div>
        </details>
        <aside className="hidden lg:block">
          <div className="card sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto p-4">
            <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold">
              <SlidersHorizontal className="size-4" aria-hidden /> Filtros
            </h2>
            <FilterForm idp="d" f={f} tree={tree} salesEnabled={salesEnabled} />
          </div>
        </aside>

        <section className="min-w-0">
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <p className="mr-auto text-sm text-ink-2">
              <strong className="font-semibold text-ink">{total}</strong> resultado{total === 1 ? "" : "s"}
            </p>
            <nav aria-label="Ordenar" className="flex gap-1 rounded-lg bg-subtle p-1 text-sm">
              {(Object.keys(SORTS) as (keyof typeof SORTS)[]).map((k) => (
                <Link
                  key={k}
                  href={href({ orden: k, pagina: 1 })}
                  aria-current={f.orden === k ? "true" : undefined}
                  className={`rounded-md px-3 py-1 font-medium transition-colors ${
                    f.orden === k ? "bg-surface text-ink shadow-card" : "text-ink-2 hover:text-ink"
                  }`}
                >
                  {SORTS[k].label}
                </Link>
              ))}
            </nav>
          </div>

          {chips.length > 0 && (
            <div className="mb-4 flex flex-wrap items-center gap-2">
              {chips.map((c) => (
                <Link
                  key={c.label}
                  href={c.remove}
                  className="inline-flex items-center gap-1 rounded-full bg-brand-soft py-1 pl-3 pr-2 text-xs font-medium text-brand-ink hover:bg-hover"
                  aria-label={`Quitar filtro ${c.label}`}
                >
                  {c.label} <X className="size-3.5" aria-hidden />
                </Link>
              ))}
              <Link href="/explorar" className="text-xs font-medium text-ink-2 underline underline-offset-2 hover:text-ink">
                Limpiar todo
              </Link>
            </div>
          )}

          {notes.length === 0 ? (
            <EmptyState icon={SearchX} title="No encontramos apuntes con esos filtros">
              Prueba con menos filtros o con otra palabra. También puedes subir el apunte que te falta.
              <div className="mt-4 flex justify-center gap-2">
                <Link href="/explorar" className="btn-ghost">Quitar filtros</Link>
                <Link href="/subir" className="btn">Subir un apunte</Link>
              </div>
            </EmptyState>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
              {notes.map((note) => <NoteCard key={note.id} note={note} />)}
            </div>
          )}

          {pages > 1 && (
            <nav aria-label="Paginación" className="mt-8 flex items-center justify-center gap-3 text-sm">
              {page > 1 ? (
                <Link className="btn-ghost" href={href({ pagina: page - 1 })}>
                  <ChevronLeft className="size-4" aria-hidden /> Anterior
                </Link>
              ) : <span />}
              <span className="text-ink-2">Página {page} de {pages}</span>
              {page < pages ? (
                <Link className="btn-ghost" href={href({ pagina: page + 1 })}>
                  Siguiente <ChevronRight className="size-4" aria-hidden />
                </Link>
              ) : <span />}
            </nav>
          )}
        </section>
      </div>
    </div>
  );
}

function FilterForm({ idp, f, tree, salesEnabled }: { idp: string; f: Filters; tree: CatalogTree; salesEnabled: boolean }) {
  return (
    <form action="/explorar" className="space-y-4">
      <div>
        <label className="label" htmlFor={`q-${idp}`}>Palabra clave</label>
        <input id={`q-${idp}`} name="q" defaultValue={f.q} className="input" placeholder="Título, materia o autor" />
      </div>
      <CascadeSelect
        key={`${f.universityId}${f.facultyId}${f.careerId}${f.subjectId}`}
        tree={tree}
        stacked
        autoSubmit
        defaults={{ universityId: f.universityId, facultyId: f.facultyId, careerId: f.careerId, subjectId: f.subjectId }}
      />
      <div>
        <label className="label">Tipo de archivo</label>
        <select name="formato" defaultValue={f.formato} className="input">
          <option value="">Todos</option>
          {Object.entries(FORMATS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
      </div>
      {salesEnabled && (
        <div>
          <label className="label">Precio</label>
          <select name="precio" defaultValue={f.precio} className="input">
            <option value="">Todos</option>
            <option value="gratis">Gratis</option>
            <option value="pago">De pago</option>
          </select>
        </div>
      )}
      <input type="hidden" name="orden" value={f.orden} />
      <div className="flex gap-2">
        <button className="btn flex-1">Aplicar</button>
        <Link href="/explorar" className="btn-ghost">Limpiar</Link>
      </div>
    </form>
  );
}
