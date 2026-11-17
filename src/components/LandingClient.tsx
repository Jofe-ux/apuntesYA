"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowRight,
  BadgeCheck,
  CalendarDays,
  Check,
  ChevronRight,
  Eye,
  FileText,
  FolderTree,
  MessageSquareQuote,
  Search,
  Sparkles,
  X,
} from "lucide-react";

/* ---------------------------------------------------------------- Hero */

type Subject = { id: string; name: string };

export function Hero({ subjects }: { subjects: Subject[] }) {
  const ref = useRef<HTMLElement>(null);

  // El resplandor y las fichas siguen al puntero (solo con mouse; en táctil queda fijo)
  function onMove(e: React.PointerEvent) {
    if (e.pointerType !== "mouse") return;
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    el.style.setProperty("--mx", `${x * 100}%`);
    el.style.setProperty("--my", `${y * 100}%`);
    el.style.setProperty("--px", `${(x - 0.5) * 2}`);
    el.style.setProperty("--py", `${(y - 0.5) * 2}`);
  }

  return (
    <section
      ref={ref}
      onPointerMove={onMove}
      className="relative isolate overflow-hidden bg-[#070b24] text-white"
      style={{ ["--mx" as string]: "70%", ["--my" as string]: "30%", ["--px" as string]: "0", ["--py" as string]: "0" }}
    >
      {/* Resplandores de fondo */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute inset-0" style={{ background: "radial-gradient(520px circle at var(--mx) var(--my), rgb(79 124 255 / 0.28), transparent 60%)" }} />
        <div className="absolute -left-24 top-1/3 size-96 rounded-full bg-[#ff8a1f]/15 blur-3xl" />
        <div className="absolute inset-0 opacity-[0.07]" style={{ backgroundImage: "radial-gradient(#fff 1px, transparent 1px)", backgroundSize: "28px 28px" }} />
      </div>

      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-[1.1fr_0.9fr] lg:py-24">
        <div>
          <p className="enter inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-sm font-medium text-white/90" style={{ ["--i" as string]: 0 }}>
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-[#ff8a1f] opacity-60" />
              <span className="relative inline-flex size-2 rounded-full bg-[#ff8a1f]" />
            </span>
            Hecho en Bolivia, para estudiantes de Bolivia
          </p>
          <h1 className="enter mt-5 text-4xl font-extrabold leading-[1.04] tracking-tight text-balance sm:text-5xl lg:text-6xl" style={{ ["--i" as string]: 1 }}>
            Los apuntes de tu carrera, <span className="text-[#ffa63d]">a un clic</span>
          </h1>
          <p className="enter mt-5 max-w-xl text-lg text-white/75" style={{ ["--i" as string]: 2 }}>
            Encuentra los apuntes de tu materia, compártelos con tus compañeros y estudia con resúmenes y quiz hechos por IA. Gratis para empezar.
          </p>

          <form action="/explorar" role="search" className="enter mt-7 flex max-w-xl flex-col gap-2 sm:flex-row" style={{ ["--i" as string]: 3 }}>
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-[#5b6485]" aria-hidden />
              <input
                name="q"
                type="search"
                aria-label="Buscar apuntes"
                placeholder="Cálculo I, Base de Datos, Derecho Civil…"
                className="h-12 w-full rounded-xl border-0 bg-white pl-11 pr-3 text-base text-[#0f1730] outline-none placeholder:text-[#5b6485] focus:ring-4 focus:ring-[#4f7cff]/50"
              />
            </div>
            <button className="h-12 rounded-xl bg-[#ff8a1f] px-6 text-base font-bold text-[#1a1030] shadow-[0_8px_24px_-8px_rgb(255_138_31/0.8)] transition hover:-translate-y-0.5 hover:bg-[#ffa63d] active:translate-y-0 active:scale-[0.98]">
              Buscar
            </button>
          </form>

          {subjects.length > 0 && (
            <div className="enter mt-4 flex flex-wrap items-center gap-2 text-sm" style={{ ["--i" as string]: 4 }}>
              <span className="text-white/60">Prueba con:</span>
              {subjects.map((s) => (
                <Link key={s.id} href={`/explorar?subjectId=${s.id}`} className="rounded-full border border-white/15 bg-white/5 px-3 py-1 font-medium text-white/90 transition hover:border-[#ffa63d] hover:bg-white/10 hover:text-white">
                  {s.name}
                </Link>
              ))}
            </div>
          )}

          <div className="enter mt-7 flex flex-wrap items-center gap-3" style={{ ["--i" as string]: 5 }}>
            <Link href="/registro" className="group inline-flex h-12 items-center gap-2 rounded-xl bg-white px-6 text-sm font-bold text-[#0b1230] transition hover:-translate-y-0.5 hover:bg-white/90 active:scale-[0.98]">
              Crear cuenta gratis <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
            </Link>
            <Link href="/explorar" className="inline-flex h-12 items-center rounded-xl border border-white/20 px-6 text-sm font-semibold text-white transition hover:bg-white/10">
              Explorar sin cuenta
            </Link>
          </div>
        </div>

        {/* Logo con fichas flotantes que reaccionan al puntero */}
        <div className="enter relative mx-auto w-full max-w-sm sm:max-w-md" style={{ ["--i" as string]: 3 }}>
          <div aria-hidden className="absolute -inset-6 rounded-[2.5rem] bg-[#4f7cff]/25 blur-3xl" />
          <div className="relative transition-transform duration-300 ease-out" style={{ transform: "translate3d(calc(var(--px) * -10px), calc(var(--py) * -10px), 0)" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-hero.webp" alt="ApuntesYA" width={800} height={800} fetchPriority="high" className="float-slow aspect-square w-full rounded-[2rem] object-cover shadow-[0_30px_80px_-20px_rgb(0_0_0/0.7)] ring-1 ring-white/20" />
          </div>
          {[
            { t: "PDF", c: "bg-[#ef4444]", pos: "-left-3 top-10 sm:-left-8", d: 14 },
            { t: "Word", c: "bg-[#2b6cff]", pos: "-right-2 top-24 sm:-right-8", d: -18 },
            { t: "Excel", c: "bg-[#1f9d55]", pos: "-left-2 bottom-24 sm:-left-8", d: 22 },
            { t: "IA ✨", c: "bg-[#ff8a1f] !text-[#1a1030]", pos: "-right-1 bottom-8 sm:-right-6", d: -12 },
          ].map((c) => (
            <span
              key={c.t}
              aria-hidden
              className={`absolute ${c.pos} rounded-xl px-3 py-1.5 text-sm font-bold text-white shadow-lg ring-1 ring-white/25 transition-transform duration-300 ease-out ${c.c}`}
              style={{ transform: `translate3d(calc(var(--px) * ${c.d}px), calc(var(--py) * ${c.d}px), 0)` }}
            >
              {c.t}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ----------------------------------------------------- Contador animado */

export function CountUp({ to }: { to: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  // El valor real se pinta desde el servidor (útil sin JS y para buscadores); al verse, cuenta desde 0
  const [n, setN] = useState(to);
  useEffect(() => {
    const el = ref.current;
    if (!el || to === 0 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let timer: ReturnType<typeof setInterval> | undefined;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        const t0 = Date.now();
        setN(0);
        timer = setInterval(() => {
          const p = Math.min(1, (Date.now() - t0) / 1200);
          setN(Math.round(to * (1 - Math.pow(1 - p, 3))));
          if (p >= 1) clearInterval(timer);
        }, 30);
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      if (timer) clearInterval(timer);
    };
  }, [to]);
  return <span ref={ref}>{n.toLocaleString("es-BO")}</span>;
}

/* ------------------------------------------- Funciones: pestañas con demo */

const FEATURES: { id: string; icon: typeof Eye; title: string; text: string; demo: ReactNode }[] = [
  {
    id: "cascada",
    icon: FolderTree,
    title: "Ordenado como tu universidad",
    text: "Universidad, facultad, carrera y materia: llegas a tu apunte en segundos.",
    demo: (
      <ul className="space-y-2 text-sm">
        {["Universidad", "Facultad", "Carrera", "Materia"].map((l, i) => (
          <li key={l} className="flex items-center gap-2" style={{ marginLeft: i * 18 }}>
            <ChevronRight className="size-4 text-brand-ink" aria-hidden />
            <span className="rounded-lg border border-line bg-surface px-3 py-1.5 font-medium">{l}</span>
          </li>
        ))}
      </ul>
    ),
  },
  {
    id: "previa",
    icon: Eye,
    title: "Vista previa real",
    text: "Ves la primera página del documento antes de descargarlo: PDF, Word, Excel o PowerPoint.",
    demo: (
      <div className="mx-auto w-44 rounded-lg border border-line bg-white p-3 text-[#1f2937] shadow-card">
        <div className="mb-2 h-2 w-3/4 rounded bg-[#1f2937]/80" />
        {[100, 92, 96, 70, 100, 88, 60].map((w, i) => <div key={i} className="mb-1.5 h-1.5 rounded bg-[#1f2937]/20" style={{ width: `${w}%` }} />)}
        <div className="mt-3 flex justify-between text-[10px] font-semibold text-[#2b6cff]"><span>Word</span><span>Pág. 1</span></div>
      </div>
    ),
  },
  {
    id: "ia",
    icon: Sparkles,
    title: "Estudia con IA",
    text: "Resumen, quiz y tarjetas de cualquier apunte, con varios motores de IA a tu elección.",
    demo: (
      <div className="space-y-2 text-sm">
        <div className="flex gap-2">
          <span className="rounded-full bg-brand px-3 py-1 text-xs font-semibold text-on-brand">Gemini</span>
          <span className="rounded-full border border-line px-3 py-1 text-xs font-semibold text-ink-2">DeepSeek</span>
        </div>
        <p className="rounded-lg bg-surface p-3 text-ink-2">RUP es un proceso iterativo e incremental dirigido por casos de uso y centrado en la arquitectura…</p>
      </div>
    ),
  },
  {
    id: "revisado",
    icon: BadgeCheck,
    title: "Contenido revisado",
    text: "Cada apunte pasa por un moderador antes de publicarse y siempre ves quién lo subió.",
    demo: (
      <div className="flex items-center gap-3 rounded-xl border border-line bg-surface p-4 text-sm">
        <span className="flex size-10 items-center justify-center rounded-full bg-good-soft text-good-ink"><BadgeCheck className="size-5" aria-hidden /></span>
        <span><strong className="block">Aprobado por un moderador</strong><span className="text-ink-2">Subido por @estudiante</span></span>
      </div>
    ),
  },
  {
    id: "pedidos",
    icon: MessageSquareQuote,
    title: "Pedidos y reseñas",
    text: "¿Falta un apunte? Pídelo a la comunidad. Valora lo que te sirvió y sigue a tus autores favoritos.",
    demo: (
      <div className="space-y-2 text-sm">
        <div className="flex items-center gap-3 rounded-xl border border-line bg-surface p-3"><span className="rounded-md bg-subtle px-2 py-1 font-bold">▲ 12</span> Busco apuntes de Contabilidad II</div>
        <div className="rounded-xl border border-line bg-surface p-3 text-warn">★★★★★ <span className="text-ink-2">“Muy claro, me salvó el parcial”</span></div>
      </div>
    ),
  },
  {
    id: "calendario",
    icon: CalendarDays,
    title: "Calendario de exámenes",
    text: "Guarda las fechas de parciales y finales de tu materia y no llegues desprevenido.",
    demo: (
      <div className="flex items-center gap-3 rounded-xl border border-line bg-surface p-4 text-sm">
        <span className="flex size-12 flex-col items-center justify-center rounded-lg bg-brand-soft leading-none text-brand-ink"><strong className="text-lg">12</strong><span className="text-[10px] uppercase">dic</span></span>
        <span><strong className="block">Segundo parcial</strong><span className="text-ink-2">Evaluación de Proyectos</span></span>
      </div>
    ),
  },
];

export function FeatureTabs() {
  const [sel, setSel] = useState(0);
  const f = FEATURES[sel];
  return (
    <div className="mt-10 grid gap-6 lg:grid-cols-[1fr_1.1fr]">
      <div role="tablist" aria-label="Funciones" className="grid gap-2">
        {FEATURES.map((x, i) => {
          const Icon = x.icon;
          const on = i === sel;
          return (
            <button
              key={x.id}
              role="tab"
              id={`tab-${x.id}`}
              aria-selected={on}
              aria-controls="feature-panel"
              onClick={() => setSel(i)}
              onPointerEnter={(e) => e.pointerType === "mouse" && setSel(i)}
              className={`flex items-start gap-3 rounded-xl border p-4 text-left transition ${on ? "border-brand bg-brand-soft shadow-card" : "border-line bg-surface hover:border-line-strong hover:bg-hover"}`}
            >
              <span className={`flex size-10 shrink-0 items-center justify-center rounded-lg ${on ? "bg-brand text-on-brand" : "bg-subtle text-brand-ink"}`}><Icon className="size-5" aria-hidden /></span>
              <span className="min-w-0">
                <span className="block font-semibold">{x.title}</span>
                <span className={`block text-sm text-ink-2 ${on ? "" : "hidden sm:block"}`}>{x.text}</span>
              </span>
            </button>
          );
        })}
      </div>
      <div
        id="feature-panel"
        role="tabpanel"
        aria-labelledby={`tab-${f.id}`}
        key={f.id}
        className="enter flex min-h-64 items-center justify-center rounded-2xl border border-line bg-subtle p-6 lg:sticky lg:top-24 lg:self-start lg:py-16"
      >
        <div className="w-full max-w-sm">{f.demo}</div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------ Quiz interactivo */

const QUIZ = {
  q: "¿Qué caracteriza al Proceso Unificado de Rational (RUP)?",
  options: ["Es un proceso iterativo e incremental", "Se ejecuta en una sola fase", "No usa casos de uso"],
  answer: 0,
  why: "RUP se organiza en ciclos iterativos e incrementales, dirigidos por casos de uso.",
};

export function QuizDemo() {
  const [pick, setPick] = useState<number | null>(null);
  return (
    <div className="card p-5" aria-label="Ejemplo interactivo del quiz de IA">
      <div className="flex gap-1.5 rounded-lg bg-subtle p-1 text-sm font-medium" aria-hidden>
        {["Resumen", "Quiz", "Tarjetas", "Preguntar"].map((t, i) => (
          <span key={t} className={`flex-1 rounded-md px-2 py-1.5 text-center ${i === 1 ? "bg-surface shadow-sm" : "text-ink-2"}`}>{t}</span>
        ))}
      </div>
      <p className="mt-5 text-sm text-ink-3">Pregunta 1 de 5 · pruébalo</p>
      <p className="mt-1 font-semibold">{QUIZ.q}</p>
      <ul className="mt-4 space-y-2 text-sm">
        {QUIZ.options.map((o, i) => {
          const done = pick !== null;
          const ok = i === QUIZ.answer;
          const cls = !done
            ? "border-line hover:border-brand hover:bg-brand-soft"
            : ok
              ? "border-good bg-good-soft text-good-ink"
              : i === pick
                ? "border-bad bg-bad-soft text-bad-ink"
                : "border-line text-ink-3";
          return (
            <li key={o}>
              <button disabled={done} onClick={() => setPick(i)} className={`flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2.5 text-left transition ${cls}`}>
                {o}
                {done && ok && <Check className="size-4 shrink-0" aria-hidden />}
                {done && !ok && i === pick && <X className="size-4 shrink-0" aria-hidden />}
              </button>
            </li>
          );
        })}
      </ul>
      {pick !== null ? (
        <div className="mt-4 rounded-lg bg-subtle px-3 py-2 text-sm" role="status">
          <strong>{pick === QUIZ.answer ? "¡Correcto! " : "Casi. "}</strong>
          {QUIZ.why}{" "}
          <button onClick={() => setPick(null)} className="font-semibold text-brand-ink underline-offset-2 hover:underline">Reintentar</button>
        </div>
      ) : (
        <p className="mt-4 rounded-lg bg-subtle px-3 py-2 text-xs text-ink-2">Ejemplo ilustrativo de cómo se ve el quiz dentro de un apunte.</p>
      )}
      <Link href="/registro" className="btn mt-4 w-full"><FileText className="size-4" aria-hidden /> Probarlo con mis apuntes</Link>
    </div>
  );
}
