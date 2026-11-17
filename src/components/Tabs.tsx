"use client";

import { useState, type ReactNode } from "react";

type Tab = { id: string; label: string; icon?: ReactNode; content: ReactNode };

/** Pestañas simples; el contenido (formularios del servidor) viene ya renderizado. */
export function Tabs({ tabs, hue = 255 }: { tabs: Tab[]; hue?: number }) {
  const [sel, setSel] = useState(tabs[0].id);
  return (
    <div style={{ ["--h" as string]: hue }} className="tone">
      <div role="tablist" className="flex flex-wrap gap-1.5 rounded-xl bg-subtle p-1">
        {tabs.map((t) => {
          const on = t.id === sel;
          return (
            <button
              key={t.id}
              role="tab"
              type="button"
              aria-selected={on}
              aria-controls={`panel-${t.id}`}
              onClick={() => setSel(t.id)}
              className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-all ${on ? "tone-solid shadow-card" : "text-ink-2 hover:bg-hover hover:text-ink"}`}
            >
              {t.icon}
              {t.label}
            </button>
          );
        })}
      </div>
      {tabs.map((t) => (
        <div key={t.id} id={`panel-${t.id}`} role="tabpanel" hidden={t.id !== sel} className="enter pt-4">
          {t.content}
        </div>
      ))}
    </div>
  );
}
