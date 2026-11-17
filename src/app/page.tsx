import Link from "next/link";
import { ArrowRight, ArrowUp, Landmark, Search, Upload } from "lucide-react";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { cardSelect, getTopAuthors } from "@/lib/queries";
import { Reveal } from "@/components/Reveal";
import { Landing } from "@/components/Landing";
import { Avatar, EmptyState, NoteCard, SectionTitle } from "@/components/ui";

const APPROVED = { status: "APPROVED" } as const;

export default async function Home() {
  const me = await getCurrentUser();
  // Visitantes: página de presentación (el botón Ingresar lleva al login). Con sesión: el sistema.
  if (!me) return <Landing />;
  const [totals, featured, recent, viewed, universities, authors, subjects] = await Promise.all([
    Promise.all([
      db.note.count({ where: APPROVED }),
      db.university.count({ where: { approved: true } }),
      db.note.aggregate({ where: APPROVED, _sum: { downloads: true } }),
    ]),
    db.note.findMany({ where: { ...APPROVED, featured: true }, orderBy: { createdAt: "desc" }, take: 8, select: cardSelect }),
    db.note.findMany({ where: APPROVED, orderBy: { createdAt: "desc" }, take: 8, select: cardSelect }),
    db.note.findMany({ where: { ...APPROVED, views: { gt: 0 } }, orderBy: { views: "desc" }, take: 8, select: cardSelect }),
    db.university.findMany({
      where: { approved: true },
      orderBy: { name: "asc" },
      take: 8,
      select: { id: true, name: true, shortName: true, _count: { select: { notes: { where: APPROVED } } } },
    }),
    getTopAuthors(5),
    popularSubjects(8),
  ]);
  const [noteCount, uniCount, dl] = totals;

  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const profile = me ? await db.user.findUnique({ where: { id: me.id }, select: { careerId: true, universityId: true, career: { select: { name: true } } } }) : null;
  const [forYou, followed, exams, requests] = await Promise.all([
    profile?.careerId || profile?.universityId
      ? db.note.findMany({
          where: { ...APPROVED, ...(profile.careerId ? { careerId: profile.careerId } : { universityId: profile.universityId! }), authorId: { not: me!.id } },
          orderBy: [{ views: "desc" }, { createdAt: "desc" }],
          take: 8,
          select: cardSelect,
        })
      : [],
    me
      ? db.note.findMany({
          where: { ...APPROVED, author: { followers: { some: { followerId: me.id } } } },
          orderBy: { createdAt: "desc" },
          take: 8,
          select: cardSelect,
        })
      : [],
    db.examEvent.findMany({
      where: { date: { gte: today }, status: "APPROVED" },
      orderBy: { date: "asc" },
      take: 3,
      include: { subject: { select: { name: true } }, university: { select: { shortName: true, name: true } } },
    }),
    db.noteRequest.findMany({
      where: { status: "OPEN" },
      orderBy: [{ votes: { _count: "desc" } }, { createdAt: "desc" }],
      take: 3,
      include: { _count: { select: { votes: true } } },
    }),
  ]);

  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-line bg-brand-soft px-5 py-8 sm:px-10 sm:py-12">
        <h1 className="max-w-2xl text-3xl font-bold tracking-tight text-balance sm:text-4xl">
          Los apuntes de tu materia, a un clic
        </h1>
        <p className="mt-2 max-w-xl text-ink-2">
          Busca por universidad, facultad, carrera o materia. Sube los tuyos y ayuda a otros estudiantes de Bolivia.
        </p>
        <form action="/explorar" role="search" className="mt-6 flex max-w-2xl flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-ink-3" aria-hidden />
            <input
              name="q"
              type="search"
              aria-label="Buscar apuntes"
              placeholder="Ej.: Cálculo I, Base de Datos, Derecho Civil…"
              className="input !min-h-12 !pl-11 !text-base"
            />
          </div>
          <button className="btn !min-h-12 !px-6 !text-base">Buscar</button>
        </form>
        {subjects.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
            <span className="text-ink-2">Populares:</span>
            {subjects.slice(0, 5).map((s) => (
              <Link
                key={s.id}
                href={`/explorar?subjectId=${s.id}`}
                className="rounded-full border border-line bg-surface px-3 py-1 font-medium text-ink hover:border-brand hover:text-brand-ink"
              >
                {s.name}
              </Link>
            ))}
          </div>
        )}
        <p className="mt-6 text-sm text-ink-2">
          <strong className="font-semibold text-ink">{noteCount}</strong> apuntes ·{" "}
          <strong className="font-semibold text-ink">{uniCount}</strong> universidades ·{" "}
          <strong className="font-semibold text-ink">{dl._sum.downloads ?? 0}</strong> descargas
        </p>
      </section>

      <div className="grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="min-w-0 space-y-9">
          {forYou.length > 0 && (
            <Rail title={profile?.career ? `Para ti · ${profile.career.name}` : "Para ti · tu universidad"} href={profile?.careerId ? `/explorar?careerId=${profile.careerId}` : `/explorar?universityId=${profile?.universityId}`}>
              {forYou.map((n) => <NoteCard key={n.id} note={n} />)}
            </Rail>
          )}

          {me && !profile?.universityId && (
            <section className="card flex flex-wrap items-center justify-between gap-3 p-4">
              <p className="text-sm text-ink-2">Elige tu universidad y carrera para ver apuntes pensados para ti.</p>
              <Link href="/bienvenida" className="btn-ghost">Personalizar</Link>
            </section>
          )}

          {followed.length > 0 && (
            <Rail title="De autores que sigues" href="/explorar">
              {followed.map((n) => <NoteCard key={n.id} note={n} />)}
            </Rail>
          )}

          {featured.length > 0 && (
            <Rail title="Destacados" href="/explorar">
              {featured.map((n) => <NoteCard key={n.id} note={n} />)}
            </Rail>
          )}

          <Reveal as="section">
            <SectionTitle title="Recién subidos" href="/explorar?orden=recientes" />
            {recent.length === 0 ? (
              <EmptyState icon={Upload} title="Todavía no hay apuntes publicados">
                Sé el primero en compartir uno. Un moderador lo revisa y lo publica.
                <div className="mt-4">
                  <Link href={me ? "/subir" : "/registro"} className="btn">Subir mi primer apunte</Link>
                </div>
              </EmptyState>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 2xl:grid-cols-4">
                {recent.map((n) => <NoteCard key={n.id} note={n} />)}
              </div>
            )}
          </Reveal>

          {viewed.length > 0 && (
            <Rail title="Más vistos" href="/explorar?orden=vistos">
              {viewed.map((n) => <NoteCard key={n.id} note={n} />)}
            </Rail>
          )}
        </div>

        <aside className="space-y-6">
          <Reveal as="section" className="card p-4">
            <SectionTitle title="Universidades" href="/universidades" linkLabel="Todas" />
            {universities.length === 0 ? (
              <p className="text-sm text-ink-2">El administrador aún no cargó universidades.</p>
            ) : (
              <ul className="-mx-2 space-y-0.5">
                {universities.map((u) => (
                  <li key={u.id}>
                    <Link
                      href={`/explorar?universityId=${u.id}`}
                      className="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-hover"
                    >
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand-ink">
                        <Landmark className="size-4" aria-hidden />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">{u.shortName ?? u.name}</span>
                        <span className="block text-xs text-ink-2">{u._count.notes} apuntes</span>
                      </span>
                      <ArrowRight className="size-4 text-ink-3" aria-hidden />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Reveal>

          {exams.length > 0 && (
            <Reveal as="section" className="card p-4">
              <SectionTitle title="Próximos exámenes" href="/calendario" linkLabel="Calendario" />
              <ul className="space-y-3">
                {exams.map((e) => (
                  <li key={e.id} className="flex items-center gap-3">
                    <span className="flex size-10 shrink-0 flex-col items-center justify-center rounded-lg bg-subtle leading-none">
                      <span className="text-base font-bold">{e.date.getUTCDate()}</span>
                      <span className="text-[10px] font-medium uppercase text-ink-2">{e.date.toLocaleDateString("es-BO", { month: "short", timeZone: "UTC" })}</span>
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{e.title}</span>
                      <span className="block truncate text-xs text-ink-2">{e.subject?.name ?? (e.university.shortName ?? e.university.name)}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </Reveal>
          )}

          {requests.length > 0 && (
            <Reveal as="section" className="card p-4">
              <SectionTitle title="Se buscan apuntes" href="/pedidos" linkLabel="Pedidos" />
              <ul className="-mx-2 space-y-0.5">
                {requests.map((r) => (
                  <li key={r.id}>
                    <Link href="/pedidos" className="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-hover">
                      <span className="flex w-9 shrink-0 flex-col items-center rounded-md bg-subtle py-1 text-xs font-semibold">
                        <ArrowUp className="size-3.5" aria-hidden />{r._count.votes}
                      </span>
                      <span className="line-clamp-2 text-sm font-medium">{r.title}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Reveal>
          )}

          {authors.length > 0 && (
            <Reveal as="section" className="card p-4">
              <SectionTitle title="Autores destacados" href="/autores" linkLabel="Ranking" />
              <ol className="-mx-2 space-y-0.5">
                {authors.map((a, i) => (
                  <li key={a.id}>
                    <Link href={`/usuarios/${a.username}`} className="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-hover">
                      <span className="w-4 text-center text-sm font-semibold text-ink-3">{i + 1}</span>
                      <Avatar username={a.username} hasAvatar={!!a.avatar} size={32} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">@{a.username}</span>
                        <span className="block text-xs text-ink-2">{a.notes} apuntes · {a.views} vistas</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ol>
            </Reveal>
          )}

          {subjects.length > 0 && (
            <Reveal as="section" className="card p-4">
              <SectionTitle title="Materias populares" />
              <div className="flex flex-wrap gap-2">
                {subjects.map((s) => (
                  <Link key={s.id} href={`/explorar?subjectId=${s.id}`} className="chip hover:bg-hover hover:text-ink">
                    {s.name}
                    <span className="text-ink-3">{s.count}</span>
                  </Link>
                ))}
              </div>
            </Reveal>
          )}

          {!me && (
            <Reveal as="section" className="card p-4">
              <h2 className="font-semibold">Comparte tus apuntes</h2>
              <p className="mt-1 text-sm text-ink-2">Crea tu cuenta gratis y ayuda a tus compañeros a estudiar.</p>
              <Link href="/registro" className="btn mt-3 w-full">Crear cuenta</Link>
            </Reveal>
          )}
        </aside>
      </div>
    </div>
  );
}

// Carril horizontal con desplazamiento táctil/teclado
function Rail({ title, href, children }: { title: string; href: string; children: React.ReactNode }) {
  return (
    <Reveal as="section">
      <SectionTitle title={title} href={href} />
      <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-3 sm:-mx-6 sm:gap-4 sm:px-6 [&>*]:w-[44%] [&>*]:shrink-0 [&>*]:snap-start sm:[&>*]:w-64">
        {children}
      </div>
    </Reveal>
  );
}

async function popularSubjects(take: number) {
  const groups = await db.note.groupBy({
    by: ["subjectId"],
    where: APPROVED,
    _count: { _all: true },
    orderBy: { _count: { subjectId: "desc" } },
    take,
  });
  const subjects = await db.subject.findMany({
    where: { id: { in: groups.map((g) => g.subjectId) } },
    select: { id: true, name: true },
  });
  return groups.flatMap((g) => {
    const s = subjects.find((x) => x.id === g.subjectId);
    return s ? [{ ...s, count: g._count._all }] : [];
  });
}
