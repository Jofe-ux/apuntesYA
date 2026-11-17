import { Download, Eye, File, Files, Flame, LifeBuoy, Lock, Star, Users } from "lucide-react";
import { BADGES, type BadgeIcon } from "@/lib/badges";

const ICONS: Record<BadgeIcon, typeof Star> = {
  file: File,
  files: Files,
  download: Download,
  eye: Eye,
  star: Star,
  "life-buoy": LifeBuoy,
  users: Users,
  flame: Flame,
};

/** Insignias ganadas; con `showLocked` muestra también las que faltan (atenuadas) como meta. */
export function BadgeGrid({ earned, showLocked = false }: { earned: string[]; showLocked?: boolean }) {
  const have = new Set(earned);
  const entries = Object.entries(BADGES).filter(([code]) => showLocked || have.has(code));
  if (entries.length === 0) return <p className="text-sm text-ink-2">Todavía no tiene insignias.</p>;
  return (
    <ul className="grid gap-2 sm:grid-cols-2">
      {entries.map(([code, b]) => {
        const Icon = ICONS[b.icon];
        const ok = have.has(code);
        return (
          <li
            key={code}
            className={`flex items-center gap-3 rounded-lg border px-3 py-2 ${ok ? "border-line bg-surface" : "border-dashed border-line bg-subtle opacity-70"}`}
          >
            <span className={`flex size-9 shrink-0 items-center justify-center rounded-full ${ok ? "bg-warn-soft text-warn-ink" : "bg-hover text-ink-3"}`}>
              {ok ? <Icon className="size-[18px]" aria-hidden /> : <Lock className="size-4" aria-hidden />}
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-medium">{b.label}</span>
              <span className="block text-xs text-ink-2">{b.description}</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/** Fila compacta de insignias ganadas (solo iconos con nombre al pasar el cursor). */
export function BadgeRow({ earned, max = 6 }: { earned: string[]; max?: number }) {
  const list = earned.filter((c) => c in BADGES);
  if (list.length === 0) return <span className="text-xs text-ink-3">Sin insignias todavía</span>;
  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      {list.slice(0, max).map((code) => {
        const b = BADGES[code];
        const Icon = ICONS[b.icon];
        return (
          <span key={code} title={`${b.label}: ${b.description}`} className="flex size-7 items-center justify-center rounded-full bg-warn-soft text-warn-ink transition-transform hover:scale-110">
            <Icon className="size-3.5" aria-hidden />
          </span>
        );
      })}
      {list.length > max && <span className="text-xs text-ink-2">+{list.length - max}</span>}
    </span>
  );
}
