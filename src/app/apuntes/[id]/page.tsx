import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, Download, Eye, FileText, Heart, Lock, Trash2, UserCheck, UserPlus } from "lucide-react";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { cardSelect } from "@/lib/queries";
import { toggleFavorite } from "@/actions/notes";
import { deleteReview, toggleFollow } from "@/actions/community";
import { timeAgo } from "@/lib/time";
import { Stars } from "@/components/Stars";
import { ReviewForm, SaveToCollection } from "@/components/community-forms";
import { AiPanel } from "@/components/AiPanel";
import { availableProviders, getAiStatus } from "@/lib/ai-quota";
import { AI_READABLE } from "@/lib/extract-text";
import { extOf } from "@/lib/formats";
import { fileLabel, isImage, isPdf, prettySize } from "@/lib/formats";
import { canAccessFiles } from "@/lib/access";
import { getSettings } from "@/lib/settings";
import { formatBs } from "@/lib/money";
import { Avatar, NoteCard, SectionTitle } from "@/components/ui";
import { ReportForm } from "@/components/forms";
import { ShareButtons } from "@/components/ShareButtons";
import { ViewTracker } from "@/components/ViewTracker";

export async function generateMetadata({ params }: PageProps<"/apuntes/[id]">) {
  const { id } = await params;
  const n = await db.note.findUnique({ where: { id }, select: { title: true, description: true, status: true, thumbnail: true } });
  if (n?.status !== "APPROVED") return {};
  const description = n.description.slice(0, 160);
  return {
    title: n.title,
    description,
    alternates: { canonical: `/apuntes/${id}` },
    openGraph: { type: "article", title: n.title, description, url: `/apuntes/${id}`, siteName: "ApuntesYA", locale: "es_BO", ...(n.thumbnail ? { images: [{ url: `/api/thumb/${id}` }] } : {}) },
    twitter: { card: n.thumbnail ? "summary_large_image" : "summary", title: n.title, description },
  };
}

export default async function NotePage({ params }: PageProps<"/apuntes/[id]">) {
  const { id } = await params;
  const [me, { salesEnabled, aiEnabled, aiSalesEnabled }] = await Promise.all([getCurrentUser(), getSettings()]);
  const note = await db.note.findUnique({
    where: { id },
    include: {
      files: { orderBy: { position: "asc" } },
      author: { select: { username: true, avatar: true } },
      university: true,
      faculty: true,
      career: true,
      subject: true,
    },
  });
  if (!note) notFound();

  const isOwner = me?.id === note.authorId;
  const isStaff = me?.role === "ADMIN" || me?.role === "MODERATOR";
  if (note.status !== "APPROVED" && !isOwner && !isStaff) notFound();

  // Las vistas las cuenta <ViewTracker> (1 por cuenta o dispositivo al día, ver /api/view)

  const main = note.files[0];
  const price = salesEnabled ? note.price : 0;
  const [entitled, fav, purchase, related, reviews, collections, following] = await Promise.all([
    canAccessFiles(note, me),
    me ? db.favorite.findUnique({ where: { userId_noteId: { userId: me.id, noteId: id } } }) : null,
    me && price > 0 ? db.purchase.findUnique({ where: { buyerId_noteId: { buyerId: me.id, noteId: id } } }) : null,
    db.note.findMany({
      where: { status: "APPROVED", subjectId: note.subjectId, id: { not: id } },
      orderBy: { views: "desc" },
      take: 4,
      select: cardSelect,
    }),
    db.review.findMany({
      where: { noteId: id },
      orderBy: { createdAt: "desc" },
      take: 30,
      include: { user: { select: { username: true, avatar: true } } },
    }),
    me ? db.collection.findMany({ where: { userId: me.id }, orderBy: { name: "asc" }, select: { id: true, name: true } }) : [],
    me && !isOwner ? db.follow.findUnique({ where: { followerId_authorId: { followerId: me.id, authorId: note.authorId } } }) : null,
  ]);
  // Estudia con IA: quién puede usarla y por qué no (mensaje claro en vez de un botón que falla)
  const aiReadable = note.files.some((f) => AI_READABLE.includes(extOf(f.originalName)));
  const aiBlocked = !me
    ? "Ingresa o crea tu cuenta gratis para usar la IA con este apunte."
    : !entitled
      ? "Compra el apunte para poder estudiarlo con IA."
      : !aiReadable
        ? "La IA lee PDF con texto, Word (.docx), PowerPoint (.pptx), Excel (.xlsx) y TXT. Este apunte solo tiene fotos o formatos que todavía no puede leer."
        : undefined;
  const [aiStatus, aiProviders] = await Promise.all([me ? getAiStatus(me.id) : null, availableProviders()]);
  const avg = note.ratingCount ? note.ratingSum / note.ratingCount : 0;
  const myReview = me ? reviews.find((r) => r.userId === me.id) : undefined;

  return (
    <div className="space-y-8">
      {note.status === "APPROVED" && !isOwner && <ViewTracker noteId={id} />}
      <div>
        <nav aria-label="Ruta" className="mb-3 flex flex-wrap items-center gap-1 text-sm text-ink-2">
          <Link href={`/explorar?universityId=${note.universityId}`} className="hover:text-ink hover:underline">
            {note.university.shortName ?? note.university.name}
          </Link>
          <ChevronRight className="size-3.5" aria-hidden />
          <Link href={`/explorar?universityId=${note.universityId}&facultyId=${note.facultyId}`} className="hover:text-ink hover:underline">
            {note.faculty.name}
          </Link>
          <ChevronRight className="size-3.5" aria-hidden />
          <Link href={`/explorar?subjectId=${note.subjectId}`} className="font-medium text-ink hover:underline">
            {note.subject.name}
          </Link>
        </nav>
        <h1 className="text-2xl font-bold tracking-tight text-balance sm:text-3xl">{note.title}</h1>
        <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-ink-2">
          {note.ratingCount > 0 ? (
            <>
              <Stars value={avg} />
              <strong className="text-ink">{avg.toFixed(1)}</strong>
              <a href="#resenas" className="hover:underline">({note.ratingCount} {note.ratingCount === 1 ? "reseña" : "reseñas"})</a>
            </>
          ) : (
            <a href="#resenas" className="hover:underline">Sin reseñas todavía</a>
          )}
        </p>
        {note.status !== "APPROVED" && (
          <p className="mt-3 rounded-lg bg-warn-soft px-3 py-2 text-sm text-warn-ink">
            Este apunte está <strong>{note.status === "PENDING" ? "en revisión" : "rechazado"}</strong>; solo tú y los moderadores pueden verlo.
          </p>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-6">
          {/* Vista previa del archivo principal */}
          <div className="card overflow-hidden">
            {!entitled || !me ? (
              <div>
                {note.thumbnail ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={`/api/thumb/${note.id}`} alt="Primera página (vista previa)" className="mx-auto max-h-[36rem] w-auto bg-white" />
                ) : (
                  <div className="flex h-56 items-center justify-center text-ink-3"><Lock className="size-10" aria-hidden /></div>
                )}
                <p className="border-t border-line bg-subtle px-3 py-2 text-center text-xs text-ink-2">
                  {!me ? (
                    <>
                      Vista previa de la primera página ·{" "}
                      <Link href="/registro" className="font-semibold text-brand-ink hover:underline">crea tu cuenta gratis</Link> o{" "}
                      <Link href="/login" className="font-semibold text-brand-ink hover:underline">ingresa</Link> para ver y descargar todo
                    </>
                  ) : (
                    "Vista previa de la primera página · compra el apunte para ver y descargar todo"
                  )}
                </p>
              </div>
            ) : main && isPdf(main.mimeType) ? (
              <>
                {/* En móvil el visor PDF incrustado no es usable: mostramos la primera página */}
                {note.thumbnail && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={`/api/thumb/${note.id}`} alt="Primera página del apunte" className="mx-auto w-full bg-white sm:hidden" />
                )}
                <iframe
                  src={`/api/files/${main.id}#page=1&toolbar=0&navpanes=0&view=FitH`}
                  title="Vista previa del apunte"
                  className={`h-[40rem] w-full bg-white ${note.thumbnail ? "hidden sm:block" : ""}`}
                />
                <p className="border-t border-line bg-subtle px-3 py-2 text-center text-xs text-ink-2">
                  ¿No se ve? <a href={`/api/files/${main.id}`} target="_blank" rel="noreferrer" className="font-medium text-brand-ink hover:underline">Ábrelo en otra pestaña</a>
                </p>
              </>
            ) : main && isImage(main.mimeType) ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={`/api/files/${main.id}`} alt={note.title} className="mx-auto max-h-[40rem] w-auto bg-white" />
            ) : note.thumbnail ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={`/api/thumb/${note.id}`} alt={`Primera página de ${note.title}`} className="mx-auto max-h-[36rem] w-auto bg-white" />
            ) : (
              <div className="flex h-52 flex-col items-center justify-center gap-2 text-ink-2">
                <FileText className="size-10" aria-hidden />
                <p className="px-4 text-center text-sm">
                  La vista previa de {main ? fileLabel(main.mimeType) : "este formato"} no está disponible. Descárgalo para verlo.
                </p>
              </div>
            )}
          </div>

          <section className="card p-5">
            <h2 className="mb-2 font-semibold">Descripción</h2>
            <p className="max-w-prose whitespace-pre-line text-sm leading-relaxed text-ink-2">{note.description}</p>
          </section>

          {aiEnabled && aiProviders.list.length > 0 && note.status === "APPROVED" && (
            <AiPanel
              noteId={id}
              initial={aiStatus}
              blocked={aiBlocked}
              providers={aiProviders.list.map((x) => ({ id: x.id, label: x.label, where: x.where }))}
              defaultProvider={aiProviders.default ?? aiProviders.list[0].id}
              salesEnabled={aiSalesEnabled}
            />
          )}

          <section id="resenas" className="card space-y-5 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-semibold">Reseñas {note.ratingCount > 0 && <span className="font-normal text-ink-2">· {avg.toFixed(1)} de 5</span>}</h2>
              {note.ratingCount > 0 && <Stars value={avg} size={18} />}
            </div>

            {note.status !== "APPROVED" ? null : isOwner ? (
              <p className="text-sm text-ink-2">No puedes valorar tu propio apunte.</p>
            ) : !me ? (
              <p className="text-sm text-ink-2"><Link href="/login" className="font-medium text-brand-ink hover:underline">Ingresa</Link> para dejar tu reseña.</p>
            ) : !entitled ? (
              <p className="text-sm text-ink-2">Compra el apunte para poder valorarlo.</p>
            ) : (
              <ReviewForm noteId={id} initialRating={myReview?.rating} initialBody={myReview?.body ?? undefined} />
            )}

            {reviews.length > 0 && (
              <ul className="divide-y divide-line border-t border-line">
                {reviews.map((r) => (
                  <li key={r.id} className="flex gap-3 py-3">
                    <Avatar username={r.user.username} hasAvatar={!!r.user.avatar} size={36} />
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-2 text-sm">
                        <Link href={`/usuarios/${r.user.username}`} className="font-medium hover:underline">@{r.user.username}</Link>
                        <Stars value={r.rating} size={14} />
                        <span className="text-xs text-ink-3">{timeAgo(r.createdAt)}</span>
                      </p>
                      {r.body && <p className="mt-1 whitespace-pre-line text-sm text-ink-2">{r.body}</p>}
                    </div>
                    {(r.userId === me?.id || isStaff) && (
                      <form action={deleteReview.bind(null, r.id)}>
                        <button className="rounded p-1.5 text-ink-3 hover:bg-hover hover:text-bad-ink" aria-label="Eliminar reseña">
                          <Trash2 className="size-4" aria-hidden />
                        </button>
                      </form>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          <div className="card space-y-4 p-4">
            {price > 0 && (
              <div>
                <p className="text-3xl font-bold">{formatBs(price)}</p>
                {entitled && !isOwner && <p className="text-sm text-good-ink">Ya tienes acceso a este apunte</p>}
                {isOwner && <p className="text-sm text-ink-2">Es tu apunte; los compradores lo pagan a este precio.</p>}
              </div>
            )}

            {!entitled && purchase?.status === "PENDING" && (
              <p className="rounded-lg bg-warn-soft px-3 py-2 text-sm text-warn-ink">
                Tu comprobante está en revisión. Te daremos acceso al confirmarlo.
              </p>
            )}
            {!entitled && purchase?.status === "REJECTED" && (
              <p className="rounded-lg bg-bad-soft px-3 py-2 text-sm text-bad-ink">
                Pago rechazado: {purchase.rejectReason}. Puedes intentarlo de nuevo.
              </p>
            )}

            {!me && note.status === "APPROVED" ? (
              <div className="space-y-2">
                <Link href="/registro" className="btn w-full"><Lock className="size-4" aria-hidden /> Crea tu cuenta para descargar</Link>
                <p className="text-center text-xs text-ink-2">
                  ¿Ya tienes cuenta? <Link href="/login" className="font-medium text-brand-ink hover:underline">Ingresa</Link>
                </p>
              </div>
            ) : entitled && main ? (
              <a className="btn w-full" href={`/api/files/${main.id}?download=1`}>
                <Download className="size-4" aria-hidden /> Descargar{note.files.length > 1 ? " archivo principal" : ""}
              </a>
            ) : price > 0 && purchase?.status !== "PENDING" ? (
              <Link href={me ? `/comprar/${id}` : "/login"} className="btn w-full">
                {me ? "Comprar apunte" : "Ingresa para comprar"}
              </Link>
            ) : null}

            {me ? (
              <form action={toggleFavorite.bind(null, id)}>
                <button className="btn-ghost w-full" aria-pressed={!!fav}>
                  <Heart className={`size-4 ${fav ? "fill-current text-bad" : ""}`} aria-hidden />
                  {fav ? "Guardado en favoritos" : "Guardar en favoritos"}
                </button>
              </form>
            ) : (
              <Link href="/login" className="btn-ghost w-full">Ingresa para guardar</Link>
            )}

            <p className="flex items-center gap-4 text-xs text-ink-2">
              <span className="inline-flex items-center gap-1"><Eye className="size-3.5" aria-hidden /> {note.views} vistas</span>
              <span className="inline-flex items-center gap-1"><Download className="size-3.5" aria-hidden /> {note.downloads} descargas</span>
              <span>{note.createdAt.toLocaleDateString("es-BO")}</span>
            </p>
          </div>

          <div className="card flex items-center gap-3 p-4">
            <Link href={`/usuarios/${note.author.username}`} className="flex min-w-0 flex-1 items-center gap-3 hover:opacity-80">
              <Avatar username={note.author.username} hasAvatar={!!note.author.avatar} size={44} />
              <span className="min-w-0">
                <span className="block text-xs text-ink-2">Subido por</span>
                <span className="block truncate font-medium">@{note.author.username}</span>
              </span>
            </Link>
            {me && !isOwner && (
              <form action={toggleFollow.bind(null, note.authorId)}>
                <button className={following ? "btn-ghost !px-3" : "btn !px-3"} aria-pressed={!!following}>
                  {following ? <UserCheck className="size-4" aria-hidden /> : <UserPlus className="size-4" aria-hidden />}
                  {following ? "Siguiendo" : "Seguir"}
                </button>
              </form>
            )}
          </div>

          <div className="card p-4">
            <h2 className="mb-2 text-sm font-semibold">Archivos ({note.files.length})</h2>
            <ul className="space-y-2.5">
              {note.files.map((f, i) => (
                <li key={f.id} className="flex items-center gap-2 text-sm">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate">{f.originalName}</span>
                    <span className="text-xs text-ink-2">
                      {i === 0 ? "Principal · " : ""}{fileLabel(f.mimeType)} · {prettySize(f.size)}
                    </span>
                  </span>
                  {entitled && me ? (
                    <a className="btn-ghost !min-h-8 !px-2.5 !py-1 text-xs" href={`/api/files/${f.id}?download=1`} aria-label={`Descargar ${f.originalName}`}>
                      <Download className="size-3.5" aria-hidden />
                    </a>
                  ) : (
                    <Lock className="size-4 text-ink-3" aria-label="Bloqueado" />
                  )}
                </li>
              ))}
            </ul>
          </div>

          {note.status === "APPROVED" && (
            <div className="card p-4">
              <h2 className="mb-2 text-sm font-semibold">Comparte este apunte</h2>
              <ShareButtons title={note.title} path={`/apuntes/${id}`} />
            </div>
          )}

          {me && note.status === "APPROVED" && <SaveToCollection noteId={id} collections={collections} />}
          {me && !isOwner && note.status === "APPROVED" && <ReportForm noteId={id} />}
        </aside>
      </div>

      {related.length > 0 && (
        <section>
          <SectionTitle title={`Más de ${note.subject.name}`} href={`/explorar?subjectId=${note.subjectId}`} />
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {related.map((n) => <NoteCard key={n.id} note={n} />)}
          </div>
        </section>
      )}
    </div>
  );
}
