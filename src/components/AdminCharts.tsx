"use client";

import { useState } from "react";

/** Barras de los últimos días; al pasar el cursor (o tocar) se resalta el día y se lee su valor. */
export function BarSpark({ data, labels, unit, hue }: { data: number[]; labels: string[]; unit: string; hue: number }) {
  const [hot, setHot] = useState<number | null>(null);
  const max = Math.max(1, ...data);
  const total = data.reduce((a, b) => a + b, 0);
  const i = hot ?? data.length - 1;
  return (
    <div style={{ ["--h" as string]: hue }} className="tone">
      <div className="mb-2 flex items-baseline justify-between text-xs">
        <span className="font-semibold tone-text">
          {data[i]} {unit}
        </span>
        <span className="text-ink-3">
          {labels[i]} · {total} en {data.length} días
        </span>
      </div>
      <div className="flex h-20 items-end gap-1" onPointerLeave={() => setHot(null)}>
        {data.map((v, k) => (
          <button
            key={k}
            type="button"
            aria-label={`${labels[k]}: ${v} ${unit}`}
            onPointerEnter={() => setHot(k)}
            onFocus={() => setHot(k)}
            onClick={() => setHot(k)}
            className="group flex h-full flex-1 items-end rounded-sm outline-none"
          >
            <span
              className={`w-full rounded-t-md transition-all duration-150 ${
                k === i
                  ? "tone-solid"
                  : "bg-[color-mix(in_oklab,var(--tc)_30%,transparent)] group-hover:bg-[color-mix(in_oklab,var(--tc)_60%,transparent)]"
              }`}
              style={{ height: `${Math.max(v ? 8 : 3, (v / max) * 100)}%` }}
            />
          </button>
        ))}
      </div>
    </div>
  );
}

export type Slice = { label: string; value: number; hue: number };

/** Anillo de estados; al pasar sobre la leyenda o el anillo se resalta ese estado. */
export function Donut({ slices }: { slices: Slice[] }) {
  const [hot, setHot] = useState<number | null>(null);
  const total = slices.reduce((a, s) => a + s.value, 0);
  const R = 42;
  const C = 2 * Math.PI * R;
  const shown = hot === null ? null : slices[hot];
  const offsets = slices.map((_, k) => slices.slice(0, k).reduce((a, s) => a + (total ? (s.value / total) * C : 0), 0));
  return (
    <div className="flex flex-wrap items-center gap-5">
      <div className="relative size-36 shrink-0">
        <svg viewBox="0 0 100 100" className="size-full -rotate-90" role="img" aria-label="Apuntes por estado">
          <circle cx="50" cy="50" r={R} fill="none" stroke="var(--subtle)" strokeWidth="12" />
          {total > 0 &&
            slices.map((s, k) => {
              const len = (s.value / total) * C;
              return (
                <circle
                  key={s.label}
                  cx="50"
                  cy="50"
                  r={R}
                  fill="none"
                  stroke={`oklch(0.62 0.17 ${s.hue})`}
                  strokeWidth={hot === k ? 15 : 12}
                  strokeDasharray={`${len} ${C - len}`}
                  strokeDashoffset={-offsets[k]}
                  className="cursor-pointer transition-all duration-150"
                  opacity={hot === null || hot === k ? 1 : 0.35}
                  onPointerEnter={() => setHot(k)}
                  onPointerLeave={() => setHot(null)}
                />
              );
            })}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-2xl font-bold">{shown ? shown.value : total}</span>
          <span className="text-[11px] text-ink-2">{shown ? shown.label : "apuntes"}</span>
        </div>
      </div>
      <ul className="space-y-1.5 text-sm">
        {slices.map((s, k) => (
          <li
            key={s.label}
            onPointerEnter={() => setHot(k)}
            onPointerLeave={() => setHot(null)}
            className={`flex cursor-default items-center gap-2 rounded-md px-2 py-1 transition-colors ${hot === k ? "bg-hover" : ""}`}
          >
            <span className="size-3 rounded-sm" style={{ background: `oklch(0.62 0.17 ${s.hue})` }} />
            <span className="text-ink-2">{s.label}</span>
            <strong className="ml-auto pl-4">{s.value}</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}
