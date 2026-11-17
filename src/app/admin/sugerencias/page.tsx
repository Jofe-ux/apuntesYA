import Link from "next/link";
import { Bug, CheckCircle2, Clock, Eye, Lightbulb, MessageCircle, Trash2 } from "lucide-react";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { deleteFeedback, replyFeedback, setFeedbackStatus } from "@/actions/feedback";
import { Avatar } from "@/components/Avatar";
import { timeAgo } from "@/lib/time";

const KIND = { BUG: { label: "Error", icon: Bug, hue: 25 }, IDEA: { label: "Idea", icon: Lightbulb, hue: 75 }, OTHER: { label: "Otro", icon: MessageCircle, hue: 255 } } as const;
const TABS = [
  { key: "NEW", label: "Nuevas", icon: Clock, hue: 25 },
  { key: "SEEN", label: "En revisión", icon: Eye, hue: 75 },
  { key: "DONE", label: "Resueltas", icon: CheckCircle2, hue: 150 },
];

export default async function AdminFeedback({ searchParams }: PageProps<"/admin/sugerencias">) {
  await requireAdmin();
  const sp = await searchParams;
  const estado = typeof sp.estado === "string" && TABS.some((t) => t.key === sp.estado) ? sp.estado : "NEW";
  const [counts, items] = await Promise.all([
    db.feedback.groupBy({ by: ["status"], _count: { _all: true } }),
    db.feedback.findMany({
      where: { status: estado },
      orderBy: { createdAt: "desc" },
      take: 100,
      include: { user: { select: { username: true, avatar: true, email: true } } },
    }),
  ]);
  const count = (k: string) => counts.find((c) => c.status === k)?._count._all ?? 0;

  return (
    <div className="space-y-4">
      <h1 className="sr-only">Sugerencias</h1>
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {TABS.map((t) => {
          const on = t.key === estado;
          const Icon = t.icon;
          return (
            <Link
              key={t.key}
              href={`/admin/sugerencias?estado=${t.key}`}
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

      {items.length === 0 && <p className="card p-8 text-center text-ink-2">No hay mensajes en esta bandeja.</p>}
      <ul className="space-y-3">
        {items.map((f) => {
          const k = KIND[f.kind as keyof typeof KIND] ?? KIND.OTHER;
          const KI = k.icon;
          return (
            <li key={f.id} style={{ ["--h" as string]: k.hue }} className="tone card space-y-3 p-4">
              <div className="flex flex-wrap items-center gap-2">
                <Avatar username={f.user.username} hasAvatar={!!f.user.avatar} size={32} />
                <span className="text-sm font-semibold">@{f.user.username}</span>
                <span className="tone-soft inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold"><KI className="size-3" aria-hidden /> {k.label}</span>
                <span className="text-xs text-ink-3">{timeAgo(f.createdAt)} · {f.user.email}</span>
                {f.page && <Link href={f.page} className="ml-auto text-xs text-brand-ink hover:underline">Desde: {f.page}</Link>}
              </div>
              <p className="whitespace-pre-line text-sm">{f.message}</p>
              {f.reply && <p className="rounded-lg bg-brand-soft px-3 py-2 text-sm text-brand-ink"><strong>Tu respuesta:</strong> {f.reply}</p>}

              <div className="flex flex-wrap items-center gap-2">
                <form action={replyFeedback.bind(null, f.id)} className="flex min-w-0 flex-1 gap-1">
                  <input name="reply" className="input !py-1.5" placeholder={f.reply ? "Editar respuesta…" : "Responder al usuario (le llega una notificación)"} maxLength={1000} />
                  <button className="btn !min-h-9 !py-1.5">Responder</button>
                </form>
                {f.status !== "SEEN" && f.status !== "DONE" && (
                  <form action={setFeedbackStatus.bind(null, f.id, "SEEN")}><button className="btn-ghost !min-h-9 !py-1.5">En revisión</button></form>
                )}
                {f.status !== "DONE" && (
                  <form action={setFeedbackStatus.bind(null, f.id, "DONE")}><button className="btn-ghost !min-h-9 !py-1.5">Marcar resuelta</button></form>
                )}
                <form action={deleteFeedback.bind(null, f.id)}>
                  <button className="btn-danger" aria-label="Eliminar mensaje"><Trash2 className="size-3.5" aria-hidden /></button>
                </form>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
