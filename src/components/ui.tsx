import Link from "next/link";
import { Download, Eye, FileImage, FileSpreadsheet, FileText, Presentation, Star } from "lucide-react";
import { fileLabel, isImage, isPdf } from "@/lib/formats";
import { formatBs } from "@/lib/money";
import { getSettings } from "@/lib/settings";
import { Avatar } from "./Avatar";
import { Alert } from "./Alert";

export { Alert, Avatar };

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold tracking-tight text-balance">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-sm text-ink-2">{description}</p>}
      </div>
      {actions}
    </div>
  );
}

export function SectionTitle({ title, href, linkLabel = "Ver todo" }: { title: string; href?: string; linkLabel?: string }) {
  return (
    <div className="mb-3 flex items-baseline justify-between gap-3">
      <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
      {href && (
        <Link href={href} className="text-sm font-medium text-brand-ink hover:underline">
          {linkLabel}
        </Link>
      )}
    </div>
  );
}

export function EmptyState({
  icon: Icon = FileText,
  title,
  children,
}: {
  icon?: typeof FileText;
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="card flex flex-col items-center gap-2 px-6 py-12 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-brand-soft text-brand-ink">
        <Icon className="size-6" aria-hidden />
      </span>
      <p className="font-semibold">{title}</p>
      {children && <div className="max-w-md text-sm text-ink-2">{children}</div>}
    </div>
  );
}

export type NoteCardData = {
  id: string;
  title: string;
  views: number;
  downloads: number;
  featured: boolean;
  thumbnail: string | null;
  price: number;
  ratingSum: number;
  ratingCount: number;
  author: { username: string; avatar?: string | null };
  subject: { name: string };
  career: { name: string };
  university: { shortName: string | null; name: string };
  files: { id: string; mimeType: string }[];
};

function FormatIcon({ mime, className }: { mime?: string; className?: string }) {
  if (!mime) return <FileText className={className} aria-hidden />;
  if (isImage(mime)) return <FileImage className={className} aria-hidden />;
  if (mime.includes("sheet") || mime.includes("excel")) return <FileSpreadsheet className={className} aria-hidden />;
  if (mime.includes("presentation") || mime.includes("powerpoint")) return <Presentation className={className} aria-hidden />;
  return <FileText className={className} aria-hidden />;
}

// Miniatura de la primera página (generada al subir). Si no existe, un icono del formato.
export function Thumb({
  noteId,
  hasThumb,
  main,
  className = "",
}: {
  noteId: string;
  hasThumb: boolean;
  main?: { id: string; mimeType: string };
  paid?: boolean; // se conserva por compatibilidad con quien lo pasa
  className?: string;
}) {
  if (hasThumb)
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={`/api/thumb/${noteId}`} alt="" className={`bg-white object-cover object-top ${className}`} loading="lazy" />
    );
  return (
    <div className={`flex flex-col items-center justify-center gap-1.5 bg-subtle text-ink-3 ${className}`}>
      <FormatIcon mime={main?.mimeType} className="size-9" />
      <span className="text-xs font-semibold uppercase tracking-wide">{main ? fileLabel(main.mimeType) : "Apunte"}</span>
    </div>
  );
}

export async function NoteCard({ note }: { note: NoteCardData }) {
  const { salesEnabled } = await getSettings();
  const main = note.files[0];
  const priced = salesEnabled && note.price > 0;
  return (
    <Link
      href={`/apuntes/${note.id}`}
      className="group flex min-w-0 flex-col overflow-hidden rounded-xl border border-line bg-surface shadow-card transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-pop"
    >
      <div className="relative aspect-[5/4] overflow-hidden border-b border-line sm:aspect-[4/3]">
        <Thumb
          noteId={note.id}
          hasThumb={!!note.thumbnail}
          main={main}
          paid={priced}
          className="size-full transition-transform duration-300 group-hover:scale-[1.02]"
        />
        {main && (
          <span className="absolute bottom-2 left-2 rounded-md bg-surface/95 px-1.5 py-0.5 text-[11px] font-semibold text-ink shadow-card">
            {fileLabel(main.mimeType)}
          </span>
        )}
        {note.featured && (
          <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-md bg-warn px-1.5 py-0.5 text-[11px] font-semibold text-black">
            <Star className="size-3" aria-hidden /> Destacado
          </span>
        )}
        {salesEnabled && (
          <span
            className={`absolute right-2 top-2 rounded-md px-1.5 py-0.5 text-[11px] font-semibold shadow-card ${
              priced ? "bg-brand text-on-brand" : "bg-good-soft text-good-ink"
            }`}
          >
            {priced ? formatBs(note.price) : "Gratis"}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-2.5 sm:gap-1.5 sm:p-3.5">
        <h3 className="line-clamp-2 text-[13px] font-semibold leading-snug text-balance group-hover:text-brand-ink sm:text-[15px]">{note.title}</h3>
        <p className="line-clamp-1 text-[11px] text-ink-2 sm:text-xs">
          {note.subject.name} · {note.university.shortName ?? note.university.name}
        </p>
        <div className="mt-auto flex items-center justify-between gap-2 pt-1 text-[11px] text-ink-2 sm:pt-2 sm:text-xs">
          <span className="flex min-w-0 items-center gap-1.5">
            <span className="hidden sm:inline-flex"><Avatar username={note.author.username} hasAvatar={!!note.author.avatar} size={20} /></span>
            <span className="truncate">{note.author.username}</span>
          </span>
          <span className="flex shrink-0 items-center gap-2.5">
            {note.ratingCount > 0 && (
              <span className="inline-flex items-center gap-1 font-medium text-ink" title={`${note.ratingCount} reseñas`}>
                <Star className="size-3.5 fill-warn text-warn" aria-hidden /> {(note.ratingSum / note.ratingCount).toFixed(1)}
              </span>
            )}
            <span className="inline-flex items-center gap-1" title="Vistas">
              <Eye className="size-3.5" aria-hidden /> {note.views}
            </span>
            <span className="hidden items-center gap-1 sm:inline-flex" title="Descargas">
              <Download className="size-3.5" aria-hidden /> {note.downloads}
            </span>
          </span>
        </div>
      </div>
    </Link>
  );
}

export { isPdf };
