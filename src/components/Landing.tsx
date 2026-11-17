import Link from "next/link";
import { Check, HandCoins, Landmark, QrCode, Sparkles, Upload, UsersRound } from "lucide-react";
import { db } from "@/lib/db";
import { Reveal } from "@/components/Reveal";
import { CountUp, FeatureTabs, Hero, QuizDemo } from "@/components/LandingClient";
import { MAX_FILE_MB } from "@/lib/formats";
import { getSettings } from "@/lib/settings";
import { formatBs } from "@/lib/money";
import { ThemeToggle } from "@/components/ThemeToggle";

const APPROVED = { status: "APPROVED" } as const;

const STEPS = [
  { n: "1", title: "Crea tu cuenta gratis", text: "Con tu correo y en menos de un minuto. Cuéntanos qué estudias y personalizamos tu inicio." },
  { n: "2", title: "Busca o sube apuntes", text: "Encuentra los de tu materia o comparte los tuyos: se publican apenas un moderador los revisa." },
  { n: "3", title: "Estudia mejor", text: "Descarga, guarda en colecciones y deja que la IA te prepare el resumen y el quiz." },
];

const FAQ = [
  ["¿Es gratis?", "Sí. Buscar, descargar y subir apuntes es gratis. La IA incluye consultas gratis cada día."],
  ["¿Para qué universidades sirve?", "Empezamos con la UPSA, pero cualquier universidad de Bolivia puede tener su espacio: se agregan según lo que suban los estudiantes."],
  ["¿Qué formatos puedo subir?", `PDF, imágenes, Word, Excel, PowerPoint y texto, hasta ${MAX_FILE_MB} MB por archivo.`],
  ["¿Puedo ganar dinero con mis apuntes?", "Está en camino: el pago por QR bancario y la billetera para autores se activarán más adelante."],
];

export async function Landing() {
  const [notes, unis, dl, popular, subjects] = await Promise.all([
    db.note.count({ where: APPROVED }),
    db.university.findMany({
      where: { approved: true },
      orderBy: { name: "asc" },
      take: 8,
      select: { id: true, name: true, shortName: true, _count: { select: { notes: { where: APPROVED } } } },
    }),
    db.note.aggregate({ where: APPROVED, _sum: { downloads: true } }),
    db.subject.findMany({ where: { notes: { some: APPROVED } }, orderBy: { notes: { _count: "desc" } }, take: 4, select: { id: true, name: true } }),
    db.subject.count(),
  ]);
  // Planes y paquetes de IA: solo se muestran cuando el administrador activó la venta
  const settings = await getSettings();
  const [plans, packs] = settings.aiSalesEnabled
    ? await Promise.all([
        db.aiPlan.findMany({ where: { active: true }, orderBy: [{ position: "asc" }, { price: "asc" }] }),
        db.aiPack.findMany({ where: { active: true }, orderBy: [{ position: "asc" }, { price: "asc" }] }),
      ])
    : [[], []];
  const showPricing = plans.length + packs.length > 0;
  const stats = [
    [notes, "apuntes publicados"],
    [unis.length, unis.length === 1 ? "universidad" : "universidades"],
    [subjects, "materias"],
    [dl._sum.downloads ?? 0, "descargas"],
  ] as const;

  return (
    <div className="bg-canvas text-ink">
      {/* ---------- Cabecera ---------- */}
      <header className="sticky top-0 z-30 border-b border-line bg-surface/95 backdrop-blur supports-[backdrop-filter]:bg-surface/80">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-sm.webp" alt="" width={36} height={36} className="size-9 rounded-lg" />
            <span className="text-lg font-bold tracking-tight">
              Apuntes<span className="text-brand">YA</span>
            </span>
          </Link>
          <nav aria-label="Secciones" className="ml-6 hidden items-center gap-1 text-sm font-medium text-ink-2 md:flex">
            {[["#funciones", "Funciones"], ["#como-funciona", "Cómo funciona"], ["#ia", "IA"], ...(showPricing ? [["#planes", "Planes"]] : []), ["#preguntas", "Preguntas"]].map(([h, l]) => (
              <a key={h} href={h} className="rounded-lg px-3 py-2 transition-colors hover:bg-hover hover:text-ink">{l}</a>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle />
            <Link href="/login" className="btn !px-5">Ingresar</Link>
          </div>
        </div>
      </header>

      <main>
        <Hero subjects={popular} />

        {/* ---------- Cifras reales ---------- */}
        <section aria-label="Cifras de la plataforma" className="border-b border-line bg-surface">
          <dl className="mx-auto grid max-w-6xl grid-cols-2 gap-y-6 px-4 py-8 sm:px-6 md:grid-cols-4">
            {stats.map(([n, l], i) => (
              <Reveal key={l} delay={i} className="text-center">
                <dt className="sr-only">{l}</dt>
                <dd className="text-3xl font-extrabold tracking-tight text-brand-ink sm:text-4xl"><CountUp to={n} /></dd>
                <dd className="text-sm text-ink-2">{l}</dd>
              </Reveal>
            ))}
          </dl>
        </section>

        {/* ---------- Funciones ---------- */}
        <section id="funciones" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6 sm:py-20">
          <Reveal>
          <h2 className="max-w-2xl text-3xl font-bold tracking-tight text-balance sm:text-4xl">Todo lo que necesitas para estudiar, en un solo lugar</h2>
          <p className="mt-3 max-w-2xl text-ink-2">Pensado para el celular y para conexiones normales. Toca una función para verla.</p>
          </Reveal>
          <Reveal delay={2}><FeatureTabs /></Reveal>
        </section>

        {/* ---------- Cómo funciona ---------- */}
        <section id="como-funciona" className="scroll-mt-20 border-y border-line bg-surface">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
            <Reveal><h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Así de simple</h2></Reveal>
            <ol className="mt-10 grid gap-6 md:grid-cols-3">
              {STEPS.map((s, i) => (
                <Reveal as="li" key={s.n} delay={i + 1} className="flex gap-4">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#ff8a1f] text-lg font-extrabold text-[#1a1030]">{s.n}</span>
                  <span>
                    <span className="block text-lg font-semibold">{s.title}</span>
                    <span className="mt-1 block text-sm leading-relaxed text-ink-2">{s.text}</span>
                  </span>
                </Reveal>
              ))}
            </ol>
            <Reveal delay={4} className="mt-10 flex flex-wrap gap-3">
              <Link href="/registro" className="btn !min-h-11 !px-6"><Upload className="size-4" aria-hidden /> Empezar ahora</Link>
              <Link href="/explorar" className="btn-ghost !min-h-11 !px-6">Ver apuntes</Link>
            </Reveal>
          </div>
        </section>

        {/* ---------- IA ---------- */}
        <section id="ia" className="mx-auto grid max-w-6xl scroll-mt-20 grid-cols-1 items-center gap-10 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-2 [&>*]:min-w-0">
          <Reveal>
            <p className="inline-flex items-center gap-2 text-sm font-semibold text-brand-ink"><Sparkles className="size-4" aria-hidden /> Estudia con IA</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-balance sm:text-4xl">Convierte cualquier apunte en material de estudio</h2>
            <ul className="mt-6 space-y-3 text-ink-2">
              {[
                "Resumen claro con los puntos clave",
                "Quiz de opciones múltiples con explicación",
                "Tarjetas de estudio para repasar",
                "Preguntas libres sobre el contenido del apunte",
                "Varios motores de IA a tu elección",
              ].map((t) => (
                <li key={t} className="flex items-start gap-2.5"><Check className="mt-0.5 size-5 shrink-0 text-good" aria-hidden /> {t}</li>
              ))}
            </ul>
            <p className="mt-5 text-sm text-ink-3">Consultas gratis cada día; si necesitas más, habrá planes y créditos por QR.</p>
          </Reveal>

          <Reveal delay={2}><QuizDemo /></Reveal>
        </section>

        {/* ---------- Planes y paquetes de IA ---------- */}
        {showPricing && (
          <section id="planes" className="scroll-mt-20 border-t border-line bg-surface">
            <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
              <Reveal>
                <h2 className="text-3xl font-bold tracking-tight text-balance sm:text-4xl">Más consultas de IA cuando las necesites</h2>
                <p className="mt-3 max-w-2xl text-ink-2">Todos los días tienes consultas gratis. Si se te acaban, elige un plan por días o créditos sueltos que no vencen.</p>
              </Reveal>

              {plans.length > 0 && (
                <>
                  <Reveal><h3 className="mt-10 text-lg font-semibold">Planes</h3></Reveal>
                  <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {plans.map((p, i) => (
                      <Reveal key={p.id} delay={i}>
                        <div className="card lift flex h-full flex-col gap-3 p-5">
                          <h4 className="font-semibold">{p.name}</h4>
                          <p className="text-sm text-ink-2"><strong className="text-ink">{p.dailyLimit}</strong> consultas por día · {p.days} días</p>
                          <p className="mt-auto text-3xl font-extrabold">{formatBs(p.price)}</p>
                          <Link href={`/creditos/plan/${p.id}`} className="btn w-full">Elegir plan</Link>
                        </div>
                      </Reveal>
                    ))}
                  </div>
                </>
              )}

              {packs.length > 0 && (
                <>
                  <Reveal><h3 className="mt-10 text-lg font-semibold">Créditos sueltos</h3></Reveal>
                  <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {packs.map((p, i) => (
                      <Reveal key={p.id} delay={i}>
                        <div className="card lift flex h-full flex-col gap-3 p-5">
                          <h4 className="font-semibold">{p.name}</h4>
                          <p className="text-sm text-ink-2"><strong className="text-ink">{p.credits}</strong> consultas · no vencen</p>
                          <p className="mt-auto text-3xl font-extrabold">{formatBs(p.price)}</p>
                          <Link href={`/creditos/paquete/${p.id}`} className="btn-ghost w-full">Comprar</Link>
                        </div>
                      </Reveal>
                    ))}
                  </div>
                </>
              )}

              {settings.hasPayment && (
                <Reveal className="mt-8 flex flex-wrap items-center gap-3 text-sm text-ink-2">
                  <span>Formas de pago:</span>
                  {settings.hasQr && <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-canvas px-3 py-1.5 font-medium text-ink"><QrCode className="size-4 text-brand-ink" aria-hidden /> QR bancario</span>}
                  {settings.hasBank && <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-canvas px-3 py-1.5 font-medium text-ink"><Landmark className="size-4 text-brand-ink" aria-hidden /> Transferencia ({settings.bankName})</span>}
                  <span>· Subes tu comprobante y se activa tras la verificación.</span>
                </Reveal>
              )}
            </div>
          </section>
        )}

        {/* ---------- Comunidad y universidades ---------- */}
        <section className="border-t border-line bg-surface">
          <div className="mx-auto grid max-w-6xl grid-cols-1 gap-10 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-[1fr_1.1fr] [&>*]:min-w-0">
            <Reveal>
              <p className="inline-flex items-center gap-2 text-sm font-semibold text-brand-ink"><UsersRound className="size-4" aria-hidden /> Comunidad</p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-balance sm:text-4xl">Una comunidad por universidad</h2>
              <p className="mt-3 text-ink-2">Los estudiantes de tu carrera ya están subiendo lo que les sirvió. Súmate, sigue a los mejores autores y gana insignias por compartir.</p>
              <p className="mt-4 flex items-start gap-2 text-sm text-ink-2"><HandCoins className="mt-0.5 size-5 shrink-0 text-brand-ink" aria-hidden /> Próximamente: vende tus apuntes y cobra por QR bancario.</p>
            </Reveal>
            <div>
              {unis.length === 0 ? (
                <p className="text-ink-2">Pronto verás aquí las universidades disponibles.</p>
              ) : (
                <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {unis.map((u, i) => (
                    <Reveal as="li" key={u.id} delay={Math.min(i, 5)}>
                      <Link href={`/explorar?universityId=${u.id}`} className="card lift flex items-center gap-3 p-4">
                        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand-ink"><Landmark className="size-5" aria-hidden /></span>
                        <span className="min-w-0">
                          <span className="block truncate font-semibold">{u.shortName ?? u.name}</span>
                          <span className="block text-sm text-ink-2">{u._count.notes} {u._count.notes === 1 ? "apunte" : "apuntes"}</span>
                        </span>
                      </Link>
                    </Reveal>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </section>

        {/* ---------- Preguntas ---------- */}
        <section id="preguntas" className="mx-auto max-w-3xl scroll-mt-20 px-4 py-16 sm:px-6 sm:py-20">
          <Reveal><h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Preguntas frecuentes</h2></Reveal>
          <div className="mt-8 space-y-2">
            {FAQ.map(([q, a], i) => (
              <Reveal key={q} delay={i}>
              <details className="card p-4">
                <summary className="cursor-pointer font-medium">{q}</summary>
                <p className="mt-2 text-sm text-ink-2">{a}</p>
              </details>
              </Reveal>
            ))}
          </div>
        </section>

        {/* ---------- Cierre ---------- */}
        <section className="bg-[#070b24] text-white">
          <Reveal className="mx-auto flex max-w-6xl flex-col items-start gap-6 px-4 py-14 sm:px-6 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="text-3xl font-bold tracking-tight text-balance sm:text-4xl">Tu próximo parcial empieza hoy</h2>
              <p className="mt-2 text-white/80">Crea tu cuenta gratis o ingresa para seguir donde lo dejaste.</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/registro" className="inline-flex h-12 items-center rounded-lg bg-[#ff8a1f] px-6 font-bold text-[#1a1030] transition-colors hover:bg-[#ffa63d] active:scale-[0.98]">Crear cuenta gratis</Link>
              <Link href="/login" className="inline-flex h-12 items-center rounded-lg border border-white/30 px-6 font-semibold transition-colors hover:bg-white/10">Ingresar</Link>
            </div>
          </Reveal>
        </section>
      </main>

      <footer className="border-t border-line bg-surface px-4 py-8 text-sm text-ink-2 sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 sm:flex-row">
          <p>© {new Date().getFullYear()} ApuntesYA · Hecho por y para estudiantes de Bolivia</p>
          <nav aria-label="Legal" className="flex gap-4">
            <Link href="/ayuda" className="hover:text-ink hover:underline">Ayuda</Link>
            <Link href="/terminos" className="hover:text-ink hover:underline">Términos</Link>
            <Link href="/privacidad" className="hover:text-ink hover:underline">Privacidad</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
