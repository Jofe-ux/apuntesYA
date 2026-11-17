"use client";

import Link from "next/link";
import { useState, useSyncExternalStore, useTransition } from "react";
import { Check, ChevronLeft, ChevronRight, Layers, ListChecks, MessageCircleQuestion, RotateCcw, Shuffle, Sparkles, X } from "lucide-react";
import { runAi, type AiStatus } from "@/actions/ai";

type Kind = "summary" | "quiz" | "flashcards" | "ask";
type Summary = { summary: string; keyPoints: string[] };
type Quiz = { questions: { q: string; options: string[]; answer: number; explanation: string }[] };
type Cards = { cards: { front: string; back: string }[] };
type Ask = { answer: string };

const TABS: { kind: Kind; label: string; icon: typeof Sparkles; hint: string }[] = [
  { kind: "summary", label: "Resumen", icon: Sparkles, hint: "Las ideas principales del apunte en pocas líneas." },
  { kind: "quiz", label: "Quiz", icon: ListChecks, hint: "5 preguntas de opción múltiple para ponerte a prueba." },
  { kind: "flashcards", label: "Tarjetas", icon: Layers, hint: "Tarjetas de estudio para repasar conceptos." },
  { kind: "ask", label: "Preguntar", icon: MessageCircleQuestion, hint: "Haz una pregunta sobre el contenido del apunte." },
];

type ProviderOpt = { id: string; label: string; where: string };

// La elección del estudiante se recuerda en su navegador. useSyncExternalStore evita desajustes al hidratar.
const KEY = "ai-provider";
const subscribe = (cb: () => void) => {
  window.addEventListener("storage", cb);
  window.addEventListener("ai-provider", cb);
  return () => { window.removeEventListener("storage", cb); window.removeEventListener("ai-provider", cb); };
};
function useStoredProvider(list: ProviderOpt[], fallback: string) {
  const stored = useSyncExternalStore(subscribe, () => { try { return localStorage.getItem(KEY); } catch { return null; } }, () => null);
  const value = list.find((p) => p.id === stored)?.id ?? fallback;
  const set = (id: string) => { try { localStorage.setItem(KEY, id); } catch {} window.dispatchEvent(new Event("ai-provider")); };
  return [value, set] as const;
}

export function AiPanel({
  noteId,
  initial,
  blocked,
  providers,
  defaultProvider,
  salesEnabled,
}: {
  noteId: string;
  initial: AiStatus | null;
  blocked?: string;
  providers: ProviderOpt[];
  defaultProvider: string;
  salesEnabled: boolean;
}) {
  const [provider, setProvider] = useStoredProvider(providers, defaultProvider);
  const [tab, setTab] = useState<Kind>("summary");
  const [status, setStatus] = useState<AiStatus | null>(initial);
  type Results = { summary?: Summary; quiz?: Quiz; flashcards?: Cards };
  const [allResults, setAllResults] = useState<Record<string, Results>>({});
  const results: Results = allResults[provider] ?? {};
  const [answers, setAnswers] = useState<{ q: string; a: string }[]>([]);
  const [question, setQuestion] = useState("");
  const [error, setError] = useState<string>();
  const [note, setNote] = useState<string>();
  const [pending, start] = useTransition();

  function run(kind: Kind, q?: string) {
    setError(undefined);
    setNote(undefined);
    const used = provider; // el motor con el que se pidió, aunque el estudiante cambie mientras espera
    start(async () => {
      const res = await runAi(noteId, kind, q, used);
      if (res.status) setStatus(res.status);
      if (!res.ok) return setError(res.error);
      if (res.cached) setNote("Este resultado ya estaba generado: no gastó tu cupo.");
      else if (res.fallbackFrom && res.provider) {
        const name = (id: string) => providers.find((p) => p.id === id)?.label ?? id;
        setNote(`${name(res.fallbackFrom)} no estaba disponible, así que respondió ${name(res.provider)}. Tu consulta cuenta una sola vez.`);
      }
      if (kind === "ask") {
        setAnswers((a) => [{ q: q ?? "", a: (res.data as Ask).answer }, ...a]);
        setQuestion("");
      } else {
        setAllResults((r) => ({ ...r, [used]: { ...r[used], [kind]: res.data } }));
      }
    });
  }

  const current = TABS.find((t) => t.kind === tab)!;
  const has = tab !== "ask" && !!results[tab];

  return (
    <section className="card space-y-4 p-5" aria-labelledby="ia-title">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="ia-title" className="flex items-center gap-2 font-semibold">
          <Sparkles className="size-[18px] text-brand-ink" aria-hidden /> Estudia con IA
        </h2>
        {status && (
          <p className="text-xs text-ink-2" aria-live="polite">
            <strong className="text-ink">{status.freeLeft}</strong> de {status.dailyFree} consultas {status.planUntil ? "de tu plan" : "gratis"} hoy
            {status.credits > 0 && <> · <strong className="text-ink">{status.credits}</strong> créditos</>}
            {salesEnabled && status.freeLeft === 0 && status.credits === 0 && (
              <> · <Link href="/creditos" className="font-medium text-brand-ink hover:underline">Conseguir más</Link></>
            )}
          </p>
        )}
      </div>

      {blocked ? (
        <p className="rounded-lg bg-subtle px-3 py-3 text-sm text-ink-2">{blocked}</p>
      ) : (
        <>
          {providers.length > 1 && (
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span id="ia-motor" className="text-ink-2">Motor de IA:</span>
              <div role="radiogroup" aria-labelledby="ia-motor" className="flex gap-1 rounded-lg bg-subtle p-1">
                {providers.map((p) => (
                  <button
                    key={p.id}
                    role="radio"
                    aria-checked={provider === p.id}
                    onClick={() => setProvider(p.id)}
                    className={`rounded-md px-3 py-1 font-medium transition-colors ${provider === p.id ? "bg-surface text-ink shadow-card" : "text-ink-2 hover:text-ink"}`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
              <span className="text-xs text-ink-3">{providers.find((p) => p.id === provider)?.where}</span>
            </div>
          )}

          <div role="tablist" aria-label="Herramientas de IA" className="flex flex-wrap gap-1 rounded-lg bg-subtle p-1">
            {TABS.map((t) => (
              <button
                key={t.kind}
                role="tab"
                aria-selected={tab === t.kind}
                onClick={() => { setTab(t.kind); setError(undefined); setNote(undefined); }}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                  tab === t.kind ? "bg-surface text-ink shadow-card" : "text-ink-2 hover:text-ink"
                }`}
              >
                <t.icon className="size-4" aria-hidden /> {t.label}
              </button>
            ))}
          </div>

          <div role="tabpanel" className="space-y-3">
            {tab === "ask" ? (
              <form
                onSubmit={(e) => { e.preventDefault(); if (question.trim().length >= 3) run("ask", question); }}
                className="flex flex-col gap-2 sm:flex-row"
              >
                <label htmlFor="ia-q" className="sr-only">Tu pregunta sobre el apunte</label>
                <input
                  id="ia-q"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  maxLength={500}
                  className="input"
                  placeholder="Ej.: ¿Cuál es la diferencia entre una función y una relación?"
                />
                <button className="btn shrink-0" disabled={pending || question.trim().length < 3}>
                  {pending ? "Pensando…" : "Preguntar"}
                </button>
              </form>
            ) : !has ? (
              <div className="flex flex-wrap items-center gap-3">
                <p className="min-w-0 flex-1 text-sm text-ink-2">{current.hint}</p>
                <button className="btn" onClick={() => run(tab)} disabled={pending}>
                  {pending ? "Leyendo el apunte…" : `Generar ${current.label.toLowerCase()}`}
                </button>
              </div>
            ) : null}

            {pending && (
              <div className="space-y-2" aria-hidden>
                <div className="h-3 w-3/4 animate-pulse rounded bg-subtle" />
                <div className="h-3 w-full animate-pulse rounded bg-subtle" />
                <div className="h-3 w-2/3 animate-pulse rounded bg-subtle" />
              </div>
            )}
            {error && <p role="alert" className="rounded-lg bg-bad-soft px-3 py-2 text-sm text-bad-ink">{error}</p>}
            {note && !error && <p role="status" className="text-xs text-ink-2">{note}</p>}

            {tab === "summary" && results.summary && <SummaryView data={results.summary} />}
            {tab === "quiz" && results.quiz && <QuizView key={JSON.stringify(results.quiz).length} data={results.quiz} />}
            {tab === "flashcards" && results.flashcards && <CardsView data={results.flashcards} />}
            {tab === "ask" && answers.length > 0 && (
              <ul className="space-y-3">
                {answers.map((x, i) => (
                  <li key={i} className="rounded-lg border border-line p-3">
                    <p className="text-sm font-medium">{x.q}</p>
                    <p className="mt-1 whitespace-pre-line text-sm text-ink-2">{x.a}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <p className="text-xs text-ink-3">
            El texto del apunte se envía a un proveedor de IA para generar la respuesta. La IA puede equivocarse: verifica con tus clases.
          </p>
        </>
      )}
    </section>
  );
}

function SummaryView({ data }: { data: Summary }) {
  return (
    <div className="space-y-3">
      <p className="text-sm leading-relaxed">{data.summary}</p>
      <ul className="list-disc space-y-1 pl-5 text-sm text-ink-2">
        {data.keyPoints.map((k, i) => <li key={i}>{k}</li>)}
      </ul>
    </div>
  );
}

function QuizView({ data }: { data: Quiz }) {
  const [picked, setPicked] = useState<number[]>(() => data.questions.map(() => -1));
  const done = picked.every((p) => p >= 0);
  const score = picked.filter((p, i) => p === data.questions[i].answer).length;
  return (
    <div className="space-y-4">
      {data.questions.map((q, i) => (
        <fieldset key={i} className="space-y-2">
          <legend className="text-sm font-medium">{i + 1}. {q.q}</legend>
          <div className="grid gap-1.5">
            {q.options.map((o, j) => {
              const answered = picked[i] >= 0;
              const isRight = j === q.answer;
              const isPicked = picked[i] === j;
              return (
                <button
                  key={j}
                  type="button"
                  disabled={answered}
                  onClick={() => setPicked((p) => p.map((v, k) => (k === i ? j : v)))}
                  className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-left text-sm transition-colors ${
                    !answered ? "border-line-strong hover:bg-hover"
                    : isRight ? "border-good bg-good-soft text-good-ink"
                    : isPicked ? "border-bad bg-bad-soft text-bad-ink"
                    : "border-line text-ink-3"
                  }`}
                >
                  <span className="flex-1">{o}</span>
                  {answered && isRight && <Check className="size-4 shrink-0" aria-label="Correcta" />}
                  {answered && isPicked && !isRight && <X className="size-4 shrink-0" aria-label="Incorrecta" />}
                </button>
              );
            })}
          </div>
          {picked[i] >= 0 && q.explanation && <p className="text-xs text-ink-2">{q.explanation}</p>}
        </fieldset>
      ))}
      {done && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-brand-soft px-4 py-3">
          <p className="text-sm font-semibold text-brand-ink">Resultado: {score} de {data.questions.length}</p>
          <button className="btn-ghost" onClick={() => setPicked(data.questions.map(() => -1))}>
            <RotateCcw className="size-4" aria-hidden /> Reintentar
          </button>
        </div>
      )}
    </div>
  );
}

function CardsView({ data }: { data: Cards }) {
  const [order, setOrder] = useState(() => data.cards.map((_, i) => i));
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const card = data.cards[order[i]];
  const go = (d: number) => { setFlipped(false); setI((x) => (x + d + order.length) % order.length); };
  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={() => setFlipped((f) => !f)}
        aria-label={flipped ? "Ver el frente de la tarjeta" : "Ver la respuesta"}
        className="flex min-h-40 w-full flex-col items-center justify-center rounded-xl border border-line-strong bg-subtle p-6 text-center transition-colors hover:bg-hover"
      >
        <span className="mb-2 text-xs font-medium text-ink-3">{flipped ? "Respuesta" : "Concepto"}</span>
        <span className={flipped ? "text-sm leading-relaxed" : "text-lg font-semibold"}>{flipped ? card.back : card.front}</span>
      </button>
      <div className="flex items-center justify-between">
        <button className="btn-ghost" onClick={() => go(-1)} aria-label="Tarjeta anterior"><ChevronLeft className="size-4" aria-hidden /></button>
        <span className="text-sm text-ink-2">{i + 1} / {order.length}</span>
        <div className="flex gap-2">
          <button
            className="btn-ghost"
            onClick={() => { setOrder((o) => [...o].sort(() => Math.random() - 0.5)); setI(0); setFlipped(false); }}
            aria-label="Barajar"
          >
            <Shuffle className="size-4" aria-hidden />
          </button>
          <button className="btn-ghost" onClick={() => go(1)} aria-label="Tarjeta siguiente"><ChevronRight className="size-4" aria-hidden /></button>
        </div>
      </div>
    </div>
  );
}
