import Link from "next/link";
import { Download, Eye, FileText, Star, Upload } from "lucide-react";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { formatBs } from "@/lib/money";
import { DeleteNoteButton } from "@/components/DeleteNoteButton";
import { Alert } from "@/components/Alert";
import { EmptyState, PageHeader, Thumb } from "@/components/ui";

export const metadata = { title: "Mis apuntes" };

const STATUS: Record<string, { label: string; cls: string }> = {
  PENDING: { label: "En revisión", cls: "bg-warn-soft text-warn-ink" },
  APPROVED: { label: "Publicado", cls: "bg-good-soft text-good-ink" },
  REJECTED: { label: "Rechazado", cls: "bg-bad-soft text-bad-ink" },
};
const TABS = [
  ["", "Todos"],
  ["APPROVED", "Publicados"],
  ["PENDING", "En revisión"],
  ["REJECTED", "Rechazados"],
] as const;

export default async function MyNotes({ searchParams }: PageProps<"/mis-apuntes">) {
  const me = await requireUser();
  const sp = await searchParams;
  const estado = typeof sp.estado === "string" && sp.estado in STATUS ? sp.estado : "";
  const { salesEnabled } = await getSettings();

  const [all, notes] = await Promise.all([
    db.note.groupBy({ by: ["status"], where: { authorId: me.id }, _count: { _all: true } }),
    db.note.findMany({
      where: { authorId: me.id, ...(estado && { status: estado }) },
      orderBy: { createdAt: "desc" },
      select: {
        id: true, title: true, status: true, rejectReason: true, views: true, downloads: true,
        ratingSum: true, ratingCount: true, price: true, thumbnail: true, createdAt: true,
        subject: { select: { name: true } },
        files: { orderBy: { position: "asc" }, take: 1, select: { id: true, mimeType: true } },
      },
    }),
  ]);
  const count = (s: string) => all.find((g) => g.status === s)?._count._all ?? 0;
  const total = all.reduce((a, g) => a + g._count._all, 0);
  const counts: Record<string, number> = { "": total, APPROVED: count("APPROVED"), PENDING: count("PENDING"), REJECTED: count("REJECTED") };

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <PageHeader
        title="Mis apuntes"
        description="Los apuntes que subiste y cómo les va."
        actions={<Link href="/subir" className="btn"><Upload className="size-4" aria-hidden /> Subir apunte</Link>}
      />
      {sp.subido && <Alert ok="¡Apunte enviado! Un moderador lo revisará y lo publicará pronto." />}

      <nav aria-label="Filtrar por estado" className="flex flex-wrap gap-2 text-sm">
        {TABS.map(([k, label]) => (
          <Link key={k} href={k ? `/mis-apuntes?estado=${k}` : "/mis-apuntes"} aria-current={estado === k ? "page" : undefined} className={estado === k ? "btn" : "btn-ghost"}>
            {label} <span className="opacity-70">{counts[k]}</span>
          </Link>
        ))}
      </nav>

      {notes.length === 0 ? (
        <EmptyState icon={FileText} title={total === 0 ? "Aún no subiste apuntes" : "No hay apuntes en este estado"}>
          {total === 0 ? "Comparte el primero y ayuda a otros estudiantes. Un moderador lo revisa antes de publicarlo." : "Prueba con otro filtro."}
          {total === 0 && <div className="mt-4"><Link href="/subir" className="btn">Subir mi primer apunte</Link></div>}
        </EmptyState>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:block sm:space-y-3">
          {notes.map((n) => (
            <li key={n.id} className="card flex flex-col gap-2 p-2.5 sm:flex-row sm:items-center sm:gap-3 sm:p-3">
              <Link href={`/apuntes/${n.id}`} className="block w-full shrink-0 overflow-hidden rounded-lg border border-line sm:w-28" aria-hidden tabIndex={-1}>
                <Thumb noteId={n.id} hasThumb={!!n.thumbnail} main={n.files[0]} paid={salesEnabled && n.price > 0} className="aspect-[4/3] w-full" />
              </Link>
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                  <Link href={`/apuntes/${n.id}`} className="line-clamp-2 min-w-0 text-[13px] font-semibold leading-snug hover:text-brand-ink sm:truncate sm:text-base">{n.title}</Link>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS[n.status].cls}`}>{STATUS[n.status].label}</span>
                  {salesEnabled && n.price > 0 && <span className="rounded-full bg-brand-soft px-2 py-0.5 text-xs font-medium text-brand-ink">{formatBs(n.price)}</span>}
                </div>
                <p className="line-clamp-1 text-[11px] text-ink-2 sm:text-xs">{n.subject.name} · {n.createdAt.toLocaleDateString("es-BO")}</p>
                <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-2">
                  <span className="inline-flex items-center gap-1"><Eye className="size-3.5" aria-hidden />{n.views} vistas</span>
                  <span className="hidden items-center gap-1 sm:inline-flex"><Download className="size-3.5" aria-hidden />{n.downloads} descargas</span>
                  {n.ratingCount > 0 && (
                    <span className="inline-flex items-center gap-1"><Star className="size-3.5 fill-warn text-warn" aria-hidden />{(n.ratingSum / n.ratingCount).toFixed(1)} ({n.ratingCount})</span>
                  )}
                </p>
                {n.status === "REJECTED" && <p className="text-xs text-bad-ink">Motivo: {n.rejectReason}</p>}
              </div>
              <div className="flex shrink-0 items-center justify-between gap-2">
                <Link href={`/apuntes/${n.id}`} className="btn-ghost !min-h-8 !px-3 !py-1">Ver</Link>
                <DeleteNoteButton noteId={n.id} title={n.title} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
