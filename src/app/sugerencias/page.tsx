import Link from "next/link";
import { Bug, CheckCircle2, Clock, Eye, Lightbulb, MessageCircle, MessageSquareReply } from "lucide-react";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { FeedbackForm } from "@/components/FeedbackForm";
import { PageHeader } from "@/components/ui";
import { timeAgo } from "@/lib/time";

export const metadata = { title: "Sugerencias", description: "Cuéntanos qué mejorar o reporta un error de ApuntesYA." };

const KIND = { BUG: { label: "Error", icon: Bug, hue: 25 }, IDEA: { label: "Idea", icon: Lightbulb, hue: 75 }, OTHER: { label: "Otro", icon: MessageCircle, hue: 255 } } as const;
const STATUS = {
  NEW: { label: "Recibida", icon: Clock, cls: "bg-subtle text-ink-2" },
  SEEN: { label: "En revisión", icon: Eye, cls: "bg-warn-soft text-warn-ink" },
  DONE: { label: "Resuelta", icon: CheckCircle2, cls: "bg-good-soft text-good-ink" },
} as const;

export default async function Suggestions({ searchParams }: PageProps<"/sugerencias">) {
  const me = await getCurrentUser();
  const sp = await searchParams;
  const from = typeof sp.desde === "string" && sp.desde.startsWith("/") ? sp.desde.slice(0, 200) : undefined;
  const mine = me ? await db.feedback.findMany({ where: { userId: me.id }, orderBy: { createdAt: "desc" }, take: 20 }) : [];

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title="Sugerencias y errores" description="Tu opinión mejora ApuntesYA. Cuéntanos qué agregarías o qué falló y lo revisamos." />
      {me ? (
        <FeedbackForm page={from} />
      ) : (
        <div className="card space-y-3 p-6 text-center">
          <p className="text-ink-2">Ingresa para enviar tu sugerencia: así podemos avisarte cuando la respondamos.</p>
          <Link href="/login" className="btn">Ingresar</Link>
        </div>
      )}

      {mine.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-semibold">Tus mensajes</h2>
          <ul className="space-y-3">
            {mine.map((f) => {
              const k = KIND[f.kind as keyof typeof KIND] ?? KIND.OTHER;
              const s = STATUS[f.status as keyof typeof STATUS] ?? STATUS.NEW;
              const KI = k.icon;
              const SI = s.icon;
              return (
                <li key={f.id} style={{ ["--h" as string]: k.hue }} className="tone card space-y-2 p-4">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="tone-soft inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold"><KI className="size-3" aria-hidden /> {k.label}</span>
                    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold ${s.cls}`}><SI className="size-3" aria-hidden /> {s.label}</span>
                    <span className="text-ink-3">{timeAgo(f.createdAt)}</span>
                  </div>
                  <p className="whitespace-pre-line text-sm">{f.message}</p>
                  {f.reply && (
                    <div className="flex gap-2 rounded-lg bg-brand-soft p-3 text-sm text-brand-ink">
                      <MessageSquareReply className="mt-0.5 size-4 shrink-0" aria-hidden />
                      <p><strong>Respuesta del equipo:</strong> {f.reply}</p>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
