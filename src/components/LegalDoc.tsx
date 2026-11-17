import Link from "next/link";
import type { Block } from "@/lib/legal";

/** Documento legal con índice lateral. Solo texto: no se interpreta HTML. */
export function LegalDoc({
  title,
  intro,
  date,
  blocks,
  other,
}: {
  title: string;
  intro: string;
  date: string;
  blocks: Block[];
  other: { href: string; label: string };
}) {
  const sections = blocks.filter((b): b is Extract<Block, { type: "h" }> => b.type === "h");
  return (
    <div className="mx-auto grid max-w-5xl gap-8 lg:grid-cols-[14rem_minmax(0,1fr)]">
      <aside className="lg:sticky lg:top-20 lg:self-start">
        <nav aria-label="Índice" className="card hidden p-4 lg:block">
          <p className="mb-2 text-xs font-medium text-ink-3">En esta página</p>
          <ol className="space-y-1.5 text-sm">
            {sections.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="text-ink-2 hover:text-brand-ink hover:underline">{s.text}</a>
              </li>
            ))}
          </ol>
        </nav>
      </aside>

      <article className="min-w-0">
        <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
        <p className="mt-2 text-sm text-ink-2">{intro}</p>
        <p className="mt-1 text-xs text-ink-3">Última actualización: {date}</p>

        <div className="mt-6 space-y-4">
          {blocks.map((b, i) =>
            b.type === "h" ? (
              <h2 key={i} id={b.id} className="scroll-mt-24 pt-4 text-lg font-semibold">{b.text}</h2>
            ) : b.type === "ul" ? (
              <ul key={i} className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-ink-2">
                {b.items.map((it, j) => <li key={j}>{it}</li>)}
              </ul>
            ) : (
              <p key={i} className="max-w-prose text-sm leading-relaxed text-ink-2">{b.text}</p>
            ),
          )}
        </div>

        <p className="mt-10 border-t border-line pt-4 text-sm">
          También lee: <Link href={other.href} className="font-medium text-brand-ink hover:underline">{other.label}</Link>
        </p>
      </article>
    </div>
  );
}
