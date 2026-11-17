"use client";

import { useEffect, useRef, useState } from "react";
import { BadgeCheck, FolderTree, Sparkles, Upload, type LucideIcon } from "lucide-react";

const TIPS: { icon: LucideIcon; title: string; text: string }[] = [
  { icon: FolderTree, title: "Encuentra tu materia", text: "Filtra por universidad, facultad y carrera en segundos." },
  { icon: Upload, title: "Comparte tus apuntes", text: "Sube PDF, fotos, Word o Excel y ayuda a tus compañeros." },
  { icon: Sparkles, title: "Estudia con IA", text: "Resumen, quiz y tarjetas de cualquier apunte, gratis cada día." },
  { icon: BadgeCheck, title: "Contenido revisado", text: "Cada apunte pasa por un moderador antes de publicarse." },
];

/** Panel de marca: resplandor que sigue al mouse y lista de ventajas; la activa rota sola y se fija al tocarla. */
export function AuthShowcase({ stats }: { stats: [number, string][] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setI((v) => (v + 1) % TIPS.length), 4000);
    return () => clearInterval(t);
  }, [paused]);

  function onMove(e: React.PointerEvent) {
    if (e.pointerType !== "mouse" || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    ref.current.style.setProperty("--mx", `${((e.clientX - r.left) / r.width) * 100}%`);
    ref.current.style.setProperty("--my", `${((e.clientY - r.top) / r.height) * 100}%`);
  }

  return (
    <div
      ref={ref}
      onPointerMove={onMove}
      className="relative isolate hidden overflow-hidden bg-[#070b24] p-10 text-white lg:flex lg:flex-col lg:justify-between xl:p-14"
      style={{ ["--mx" as string]: "30%", ["--my" as string]: "25%" }}
    >
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute inset-0" style={{ background: "radial-gradient(480px circle at var(--mx) var(--my), rgb(79 124 255 / 0.3), transparent 60%)" }} />
        <div className="absolute -bottom-24 -right-16 size-96 rounded-full bg-[#ff8a1f]/15 blur-3xl" />
        <div className="absolute inset-0 opacity-[0.07]" style={{ backgroundImage: "radial-gradient(#fff 1px, transparent 1px)", backgroundSize: "28px 28px" }} />
      </div>

      <div className="flex items-center gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo-sm.webp" alt="" width={44} height={44} className="size-11 rounded-xl" />
        <span className="text-xl font-bold tracking-tight">Apuntes<span className="text-[#ffa63d]">YA</span></span>
      </div>

      <div>
        <h2 className="max-w-md text-4xl font-extrabold leading-tight tracking-tight text-balance xl:text-5xl">
          Estudia mejor con los apuntes de <span className="text-[#ffa63d]">tu universidad</span>
        </h2>
        <ul className="mt-8 max-w-md space-y-2" onPointerEnter={() => setPaused(true)} onPointerLeave={() => setPaused(false)}>
          {TIPS.map((t, k) => {
            const Icon = t.icon;
            const on = k === i;
            return (
              <li key={t.title}>
                <button
                  type="button"
                  onClick={() => setI(k)}
                  aria-pressed={on}
                  className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left transition-all duration-300 ${on ? "border-white/25 bg-white/10" : "border-transparent opacity-60 hover:opacity-100"}`}
                >
                  <span className={`flex size-10 shrink-0 items-center justify-center rounded-lg transition-colors ${on ? "bg-[#ff8a1f] text-[#1a1030]" : "bg-white/10"}`}><Icon className="size-5" aria-hidden /></span>
                  <span>
                    <span className="block font-semibold">{t.title}</span>
                    <span className={`block text-sm text-white/75 transition-all ${on ? "max-h-12 opacity-100" : "max-h-0 overflow-hidden opacity-0"}`}>{t.text}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <dl className="flex gap-8">
        {stats.map(([n, l]) => (
          <div key={l}>
            <dd className="text-2xl font-extrabold">{n.toLocaleString("es-BO")}</dd>
            <dt className="text-sm text-white/65">{l}</dt>
          </div>
        ))}
      </dl>
    </div>
  );
}
