import Link from "next/link";
import { ChevronDown, Crown, Download, Eye, FileText, Medal, Trophy, UserRound, Users } from "lucide-react";
import { db } from "@/lib/db";
import { getTopAuthors } from "@/lib/queries";
import { Avatar, EmptyState, PageHeader } from "@/components/ui";
import { BadgeRow } from "@/components/Badges";

export const metadata = { title: "Ranking de autores" };

// Oro, plata y bronce
const PODIUM = [
  { hue: 85, label: "1.º", icon: Crown },
  { hue: 250, label: "2.º", icon: Medal },
  { hue: 45, label: "3.º", icon: Medal },
];

export default async function Authors() {
  const authors = await getTopAuthors(30);
  const ids = authors.map((a) => a.id);
  const [badges, followers, notes] = await Promise.all([
    db.userBadge.findMany({ where: { userId: { in: ids } }, select: { userId: true, code: true } }),
    db.follow.groupBy({ by: ["authorId"], where: { authorId: { in: ids } }, _count: { _all: true } }),
    db.note.findMany({
      where: { authorId: { in: ids }, status: "APPROVED" },
      orderBy: { views: "desc" },
      select: { id: true, authorId: true, title: true, thumbnail: true, views: true },
    }),
  ]);
  const info = (id: string) => ({
    badges: badges.filter((b) => b.userId === id).map((b) => b.code),
    followers: followers.find((f) => f.authorId === id)?._count._all ?? 0,
    top: notes.filter((n) => n.authorId === id).slice(0, 4),
  });

  const total = authors.reduce((a, x) => ({ n: a.n + x.notes, v: a.v + x.views, d: a.d + x.downloads }), { n: 0, v: 0, d: 0 });
  const maxViews = Math.max(1, ...authors.map((a) => a.views));
  const podium = authors.slice(0, 3);
  const rest = authors.slice(3);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader title="Ranking de autores" description="Los estudiantes cuyos apuntes más ayudan a la comunidad, por vistas." />
      {authors.length === 0 ? (
        <EmptyState icon={Trophy} title="Aún no hay ranking">
          Aparecerá cuando se publiquen los primeros apuntes.
        </EmptyState>
      ) : (
        <>
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              [Users, "Autores", authors.length, 255],
              [FileText, "Apuntes", total.n, 200],
              [Eye, "Vistas", total.v, 150],
              [Download, "Descargas", total.d, 45],
            ].map(([Icon, label, n, hue]) => {
              const I = Icon as typeof Users;
              return (
                <div key={label as string} style={{ ["--h" as string]: hue as number }} className="tone card flex items-center gap-3 p-3">
                  <span className="tone-soft flex size-10 shrink-0 items-center justify-center rounded-xl"><I className="size-5" aria-hidden /></span>
                  <span>
                    <dd className="text-xl font-extrabold leading-none">{(n as number).toLocaleString("es-BO")}</dd>
                    <dt className="text-xs text-ink-2">{label as string}</dt>
                  </span>
                </div>
              );
            })}
          </dl>

          {/* Podio */}
          <div className={`grid grid-cols-2 gap-3 ${podium.length === 1 ? "sm:grid-cols-1" : podium.length === 2 ? "sm:grid-cols-2" : "sm:grid-cols-3"}`}>
            {podium.map((a, i) => {
              const p = PODIUM[i];
              const x = info(a.id);
              const Icon = p.icon;
              return (
                <Link
                  key={a.id}
                  href={`/usuarios/${a.username}`}
                  style={{ ["--h" as string]: p.hue }}
                  className={`tone card lift group relative flex flex-col items-center gap-2 p-3 text-center sm:p-5 ${i === 0 ? "tone-ring col-span-2 sm:col-span-1 sm:-translate-y-2" : ""}`}
                >
                  <span className="tone-solid absolute left-3 top-3 flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold">
                    <Icon className="size-3.5" aria-hidden /> {p.label}
                  </span>
                  <span className="rounded-full p-1 tone-ring"><Avatar username={a.username} hasAvatar={!!a.avatar} size={72} /></span>
                  <span className="min-w-0">
                    <span className="block truncate text-lg font-bold group-hover:underline">@{a.username}</span>
                    <span className="block truncate text-xs text-ink-2">{a.university ? (a.university.shortName ?? a.university.name) : "Sin universidad"}</span>
                  </span>
                  <span className="flex gap-3 text-sm text-ink-2">
                    <span title="Apuntes" className="inline-flex items-center gap-1"><FileText className="size-4" aria-hidden />{a.notes}</span>
                    <span title="Vistas" className="inline-flex items-center gap-1"><Eye className="size-4" aria-hidden />{a.views}</span>
                    <span title="Descargas" className="inline-flex items-center gap-1"><Download className="size-4" aria-hidden />{a.downloads}</span>
                  </span>
                  <BadgeRow earned={x.badges} max={5} />
                  <span className="text-xs text-ink-3">{x.followers} {x.followers === 1 ? "seguidor" : "seguidores"}</span>
                </Link>
              );
            })}
          </div>

          {/* Resto del ranking: cada fila se abre para ver su mejor material */}
          {rest.length > 0 && (
            <ol start={4} className="grid grid-cols-2 gap-2 sm:block sm:space-y-2">
              {rest.map((a, k) => {
                const x = info(a.id);
                return (
                  <li key={a.id} className="has-[details[open]]:col-span-2">
                    <details className="card group h-full overflow-hidden" style={{ ["--h" as string]: 255 }}>
                      <summary className="flex h-full cursor-pointer list-none flex-col items-center gap-2 px-2 py-3 text-center transition-colors hover:bg-hover sm:flex-row sm:gap-3 sm:px-4 sm:text-left">
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-subtle text-sm font-bold text-ink-2">{k + 4}</span>
                        <Avatar username={a.username} hasAvatar={!!a.avatar} size={40} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-medium">@{a.username}</span>
                          <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-subtle">
                            <span className="block h-full rounded-full bg-brand transition-[width]" style={{ width: `${Math.max(4, (a.views / maxViews) * 100)}%` }} />
                          </span>
                        </span>
                        <span className="hidden items-center gap-4 text-sm text-ink-2 sm:flex">
                          <span className="inline-flex items-center gap-1.5" title="Apuntes"><FileText className="size-4" aria-hidden />{a.notes}</span>
                          <span className="inline-flex items-center gap-1.5" title="Vistas"><Eye className="size-4" aria-hidden />{a.views}</span>
                          <span className="inline-flex items-center gap-1.5" title="Descargas"><Download className="size-4" aria-hidden />{a.downloads}</span>
                        </span>
                        <ChevronDown className="size-4 shrink-0 text-ink-3 transition-transform group-open:rotate-180" aria-hidden />
                      </summary>
                      <div className="space-y-3 border-t border-line bg-canvas p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                          <span className="text-ink-2">
                            {a.university ? (a.university.shortName ?? a.university.name) : "Sin universidad"} · {x.followers} {x.followers === 1 ? "seguidor" : "seguidores"}
                          </span>
                          <BadgeRow earned={x.badges} />
                        </div>
                        {x.top.length > 0 && (
                          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                            {x.top.map((n) => (
                              <li key={n.id}>
                                <Link href={`/apuntes/${n.id}`} className="lift block overflow-hidden rounded-lg border border-line bg-surface">
                                  <span className="block aspect-[4/3] overflow-hidden bg-white">
                                    {n.thumbnail ? (
                                      // eslint-disable-next-line @next/next/no-img-element
                                      <img src={`/api/thumb/${n.id}`} alt="" loading="lazy" className="size-full object-cover object-top" />
                                    ) : (
                                      <span className="flex size-full items-center justify-center text-ink-3"><FileText className="size-6" aria-hidden /></span>
                                    )}
                                  </span>
                                  <span className="line-clamp-2 block px-2 py-1.5 text-xs font-medium">{n.title}</span>
                                </Link>
                              </li>
                            ))}
                          </ul>
                        )}
                        <Link href={`/usuarios/${a.username}`} className="btn-ghost !min-h-8 text-xs"><UserRound className="size-3.5" aria-hidden /> Ver perfil completo</Link>
                      </div>
                    </details>
                  </li>
                );
              })}
            </ol>
          )}
        </>
      )}
    </div>
  );
}
