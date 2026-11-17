"use client";

import { useActionState, useState } from "react";
import { Bug, Lightbulb, MessageCircle, Send } from "lucide-react";
import { sendFeedback } from "@/actions/feedback";
import type { FormState } from "@/actions/auth";
import { Alert } from "./Alert";
import { SubmitButton } from "./forms";

const KINDS = [
  { id: "IDEA", label: "Idea o mejora", hint: "Algo que te gustaría que tuviera ApuntesYA", icon: Lightbulb, hue: 75 },
  { id: "BUG", label: "Algo no funciona", hint: "Un error, algo que se ve mal o se traba", icon: Bug, hue: 25 },
  { id: "OTHER", label: "Otro", hint: "Una duda o comentario", icon: MessageCircle, hue: 255 },
];

export function FeedbackForm({ page }: { page?: string }) {
  const [state, action] = useActionState<FormState, FormData>(sendFeedback, undefined);
  const [kind, setKind] = useState("IDEA");
  const [len, setLen] = useState(0);
  const cur = KINDS.find((k) => k.id === kind)!;
  return (
    <form action={action} className="card space-y-4 p-5" onReset={() => setLen(0)}>
      <input type="hidden" name="page" value={page ?? ""} />
      <input type="hidden" name="kind" value={kind} />
      <Alert error={state?.error} ok={state?.ok} />

      <fieldset>
        <legend className="label">¿Qué quieres contarnos?</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {KINDS.map((k) => {
            const on = k.id === kind;
            const Icon = k.icon;
            return (
              <button
                key={k.id}
                type="button"
                aria-pressed={on}
                onClick={() => setKind(k.id)}
                style={{ ["--h" as string]: k.hue }}
                className={`tone flex items-center gap-2.5 rounded-xl border p-3 text-left transition-all hover:-translate-y-0.5 ${on ? "tone-soft tone-ring border-transparent font-semibold" : "border-line bg-surface hover:bg-hover"}`}
              >
                <span className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${on ? "tone-solid" : "bg-subtle text-ink-2"}`}><Icon className="size-[18px]" aria-hidden /></span>
                <span className="text-sm">{k.label}</span>
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-xs text-ink-2">{cur.hint}</p>
      </fieldset>

      <div>
        <label className="label" htmlFor="message">Tu mensaje</label>
        <textarea
          id="message"
          name="message"
          rows={5}
          required
          minLength={10}
          maxLength={2000}
          onChange={(e) => setLen(e.target.value.length)}
          placeholder={kind === "BUG" ? "¿Qué estabas haciendo y qué pasó? Si sale un mensaje de error, escríbelo." : "Cuéntanos tu idea con el mayor detalle que puedas."}
          className="input"
        />
        <p className="mt-1 text-right text-xs text-ink-3">{len}/2000</p>
      </div>
      <SubmitButton className="btn w-full sm:w-auto"><Send className="size-4" aria-hidden /> Enviar mensaje</SubmitButton>
    </form>
  );
}
