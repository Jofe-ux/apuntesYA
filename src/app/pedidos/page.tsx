import Link from "next/link";
import { ArrowUp, HandHelping, Trash2, Upload } from "lucide-react";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { getCatalogTree } from "@/lib/queries";
import { deleteRequest, toggleRequestVote } from "@/actions/community";
import { RequestForm } from "@/components/community-forms";
import { EmptyState, PageHeader } from "@/components/ui";
import { timeAgo } from "@/lib/time";

export const metadata = { title: "Pedidos de apuntes" };

export default async function Requests({ searchParams }: PageProps<"/pedidos">) {
  const sp = await searchParams;
  const done = sp.estado === "resueltos";
  const me = await getCurrentUser();
  const staff = me?.role === "ADMIN" || me?.role === "MODERATOR";

  const [tree, requests] = await Promise.all([
    getCatalogTree(),
    db.noteRequest.findMany({
      where: { status: done ? "FULFILLED" : "OPEN" },
      orderBy: done ? { createdAt: "desc" } : [{ votes: { _count: "desc" } }, { createdAt: "desc" }],
      take: 60,
      include: {
        user: { select: { username: true } },
        subject: { select: { name: true } },
        university: { select: { shortName: true, name: true } },
        _count: { select: { votes: true } },
        votes: me ? { where: { userId: me.id }, select: { userId: true } } : false,
      },
    }),
  ]);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title="Pedidos de apuntes"
        description="¿No encuentras el apunte de tu materia? Pídelo; otro estudiante puede subirlo. Vota los que tú también necesitas."
      />

      {me ? (
        <RequestForm tree={tree} />
      ) : (
        <div className="card flex flex-wrap items-center justify-between gap-3 p-4">
          <p className="text-sm text-ink-2">Ingresa para pedir un apunte o votar los pedidos.</p>
          <Link href="/login" className="btn">Ingresar</Link>
        </div>
      )}

      <nav aria-label="Estado" className="flex gap-2 text-sm">
        <Link href="/pedidos" className={done ? "btn-ghost" : "btn"}>Abiertos</Link>
        <Link href="/pedidos?estado=resueltos" className={done ? "btn" : "btn-ghost"}>Resueltos</Link>
      </nav>

      {requests.length === 0 ? (
        <EmptyState icon={HandHelping} title={done ? "Aún no hay pedidos resueltos" : "No hay pedidos abiertos"}>
          {done ? "Aparecerán cuando alguien suba un apunte que responda un pedido." : "¡Haz el primero arriba!"}
        </EmptyState>
      ) : (
        <ul className="space-y-3">
          {requests.map((r) => {
            const voted = Array.isArray(r.votes) && r.votes.length > 0;
            const mine = r.userId === me?.id;
            return (
              <li key={r.id} className="card flex gap-4 p-4">
                {!done && (
                  <form action={toggleRequestVote.bind(null, r.id)} className="shrink-0">
                    <button
                      disabled={!me || mine}
                      aria-pressed={voted}
                      aria-label={`Yo también lo necesito (${r._count.votes} votos)`}
                      className={`flex w-14 flex-col items-center rounded-lg border px-2 py-2 text-xs font-semibold transition-colors disabled:cursor-default ${
                        voted ? "border-brand bg-brand-soft text-brand-ink" : "border-line-strong text-ink-2 enabled:hover:bg-hover"
                      }`}
                    >
                      <ArrowUp className="size-4" aria-hidden />
                      {r._count.votes}
                    </button>
                  </form>
                )}
                <div className="min-w-0 flex-1">
                  <h2 className="font-semibold leading-snug text-balance">{r.title}</h2>
                  {r.description && <p className="mt-0.5 text-sm text-ink-2">{r.description}</p>}
                  <p className="mt-1 text-xs text-ink-2">
                    {[r.subject?.name, r.university ? (r.university.shortName ?? r.university.name) : null].filter(Boolean).join(" · ")}
                    {r.subject || r.university ? " · " : ""}
                    pedido por @{r.user.username} · {timeAgo(r.createdAt)}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {done && r.fulfilledNoteId ? (
                      <Link href={`/apuntes/${r.fulfilledNoteId}`} className="btn">Ver el apunte</Link>
                    ) : (
                      !mine && (
                        <Link href={me ? `/subir?pedido=${r.id}` : "/login"} className="btn-ghost">
                          <Upload className="size-4" aria-hidden /> Tengo este apunte
                        </Link>
                      )
                    )}
                    {(mine || staff) && (
                      <form action={deleteRequest.bind(null, r.id)}>
                        <button className="btn-danger" aria-label="Eliminar pedido">
                          <Trash2 className="size-3.5" aria-hidden /> Eliminar
                        </button>
                      </form>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
