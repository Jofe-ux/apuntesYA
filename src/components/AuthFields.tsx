"use client";

import { useState, type ComponentProps } from "react";
import { Check, Eye, EyeOff, Lock, type LucideIcon } from "lucide-react";

type Props = ComponentProps<"input"> & { label: string; icon: LucideIcon; hint?: string };

/** Campo con ícono a la izquierda; las contraseñas traen botón para mostrar u ocultar. */
export function IconField({ label, icon: Icon, hint, id, type = "text", ...rest }: Props) {
  const [show, setShow] = useState(false);
  const isPw = type === "password";
  return (
    <div>
      <label className="label" htmlFor={id}>{label}</label>
      <div className="group relative">
        <Icon className="pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-ink-3 transition-colors group-focus-within:text-brand" aria-hidden />
        <input id={id} type={isPw && show ? "text" : type} className={`input !min-h-11 !pl-10 !text-base ${isPw ? "!pr-11" : ""}`} {...rest} />
        {isPw && (
          <button
            type="button"
            onClick={() => setShow((v) => !v)}
            aria-label={show ? "Ocultar contraseña" : "Mostrar contraseña"}
            aria-pressed={show}
            className="absolute right-1.5 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-lg text-ink-3 transition-colors hover:bg-hover hover:text-ink"
          >
            {show ? <EyeOff className="size-[18px]" aria-hidden /> : <Eye className="size-[18px]" aria-hidden />}
          </button>
        )}
      </div>
      {hint && <p className="mt-1 text-xs text-ink-3">{hint}</p>}
    </div>
  );
}

/** Contraseña con medidor de fuerza y lista de requisitos que se marcan al cumplirse. */
export function NewPasswordField({ id = "password", label }: { id?: string; label: string }) {
  const [pw, setPw] = useState("");
  const checks = [
    { ok: pw.length >= 8, t: "8 o más caracteres" },
    { ok: /[a-zA-Z]/.test(pw) && /\d/.test(pw), t: "Letras y números" },
    { ok: /[^a-zA-Z0-9]/.test(pw) || (pw.length >= 12 && /[A-Z]/.test(pw) && /[a-z]/.test(pw)), t: "Un símbolo o 12+ caracteres" },
  ];
  const score = checks.filter((c) => c.ok).length;
  const levels = [
    { t: "Escribe tu contraseña", c: "bg-line-strong" },
    { t: "Débil", c: "bg-bad" },
    { t: "Aceptable", c: "bg-warn" },
    { t: "Fuerte", c: "bg-good" },
  ];
  const lv = pw ? levels[Math.max(1, score)] : levels[0];
  return (
    <div>
      <IconFieldPassword id={id} label={label} onChange={setPw} />
      <div className="mt-2 flex gap-1" aria-hidden>
        {[1, 2, 3].map((n) => (
          <span key={n} className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${pw && score >= n ? lv.c : "bg-subtle"}`} />
        ))}
      </div>
      <p className="mt-1 text-xs font-medium text-ink-2" aria-live="polite">{lv.t}</p>
      <ul className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-xs">
        {checks.map((c) => (
          <li key={c.t} className={`inline-flex items-center gap-1 transition-colors ${c.ok ? "text-good-ink" : "text-ink-3"}`}>
            <Check className={`size-3 ${c.ok ? "" : "opacity-30"}`} aria-hidden /> {c.t}
          </li>
        ))}
      </ul>
    </div>
  );
}


function IconFieldPassword({ id, label, onChange }: { id: string; label: string; onChange: (v: string) => void }) {
  return (
    <IconField
      id={id}
      name="password"
      type="password"
      label={label}
      icon={Lock}
      required
      minLength={8}
      autoComplete="new-password"
      onChange={(e) => onChange(e.target.value)}
    />
  );
}
