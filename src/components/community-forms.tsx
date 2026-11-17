"use client";

import { useActionState, useState, useTransition } from "react";
import { Star } from "lucide-react";
import { createCollection, createExam, createRequest, saveReview, saveToCollection } from "@/actions/community";
import type { FormState } from "@/actions/auth";
import type { CatalogTree } from "@/lib/queries";
import { Alert } from "./Alert";
import { CascadeSelect } from "./CascadeSelect";
import { SubmitButton } from "./forms";

/**
 * Envío manual para formularios con selector en cascada. Con <form action> React 19 vacía los
 * campos tras cada respuesta (incluso en errores) y el usuario perdería su selección; aquí el
 * formulario solo se limpia cuando la acción tuvo éxito.
 */
function useManualForm(run: (prev: FormState, fd: FormData) => Promise<FormState>) {
  const [state, setState] = useState<FormState>();
  const [nonce, setNonce] = useState(0);
  const [pending, start] = useTransition();
  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    start(async () => {
      const res = await run(undefined, fd);
      setState(res);
      if (res?.ok) setNonce((n) => n + 1); // éxito: remonta el formulario vacío
    });
  };
  return { state, nonce, pending, onSubmit };
}

export function ReviewForm({ noteId, initialRating, initialBody }: { noteId: string; initialRating?: number; initialBody?: string }) {
  const [state, action] = useActionState<FormState, FormData>(saveReview, undefined);
  const [rating, setRating] = useState(initialRating ?? 0);
  const [hover, setHover] = useState(0);
  const shown = hover || rating;
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="noteId" value={noteId} />
      <input type="hidden" name="rating" value={rating || ""} />
      <div>
        <p className="label">{initialRating ? "Tu valoración" : "¿Qué te pareció este apunte?"}</p>
        <div className="flex gap-1" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((i) => (
            <button
              key={i}
              type="button"
              aria-label={`${i} ${i === 1 ? "estrella" : "estrellas"}`}
              aria-pressed={rating === i}
              onMouseEnter={() => setHover(i)}
              onClick={() => setRating(i)}
              className="rounded p-0.5 transition-transform hover:scale-110"
            >
              <Star className={`size-7 ${i <= shown ? "fill-warn text-warn" : "text-line-strong"}`} aria-hidden />
            </button>
          ))}
        </div>
      </div>
      <textarea
        name="body"
        rows={3}
        maxLength={1000}
        defaultValue={state?.values?.body ?? initialBody}
        className="input"
        placeholder="Cuéntales a otros si está completo, claro y actualizado (opcional)"
      />
      <Alert error={state?.error} ok={state?.ok} />
      <SubmitButton>{initialRating ? "Actualizar reseña" : "Publicar reseña"}</SubmitButton>
    </form>
  );
}

export function SaveToCollection({ noteId, collections }: { noteId: string; collections: { id: string; name: string }[] }) {
  const [state, action] = useActionState<FormState, FormData>(saveToCollection, undefined);
  const [choice, setChoice] = useState(collections[0]?.id ?? "__new__");
  return (
    <details className="group">
      <summary className="btn-ghost w-full list-none [&::-webkit-details-marker]:hidden">Guardar en una colección</summary>
      <form action={action} className="mt-2 space-y-2">
        <input type="hidden" name="noteId" value={noteId} />
        <select name="collectionId" className="input" value={choice} onChange={(e) => setChoice(e.target.value)}>
          {collections.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          <option value="__new__">Nueva colección…</option>
        </select>
        {choice === "__new__" && (
          <input name="newName" className="input" placeholder="Ej.: Cálculo — Parcial 1" maxLength={40} required />
        )}
        <Alert error={state?.error} ok={state?.ok} />
        <SubmitButton className="btn w-full">Guardar</SubmitButton>
      </form>
    </details>
  );
}

export function CreateCollectionForm() {
  const [state, action] = useActionState<FormState, FormData>(createCollection, undefined);
  return (
    <form action={action} className="flex flex-wrap items-start gap-2">
      <div className="min-w-48 flex-1">
        <label className="sr-only" htmlFor="coll-name">Nombre de la colección</label>
        <input id="coll-name" name="name" className="input" placeholder="Nueva colección (ej.: Finales 2026)" maxLength={40} required defaultValue={state?.values?.name} />
      </div>
      <SubmitButton>Crear</SubmitButton>
      <div className="w-full"><Alert error={state?.error} ok={state?.ok} /></div>
    </form>
  );
}

export function RequestForm({ tree }: { tree: CatalogTree }) {
  const { state, nonce, pending, onSubmit } = useManualForm(createRequest);
  return (
    <form key={nonce} onSubmit={onSubmit} className="card space-y-4 p-5">
      <h2 className="font-semibold">Pide un apunte que no encuentras</h2>
      <div>
        <label className="label" htmlFor="req-title">¿Qué necesitas?</label>
        <input id="req-title" name="title" className="input" required minLength={5} maxLength={120} placeholder="Ej.: Resumen de Álgebra Lineal — Unidad 3" />
      </div>
      <div>
        <label className="label" htmlFor="req-desc">Detalles <span className="text-ink-3">(opcional)</span></label>
        <textarea id="req-desc" name="description" rows={2} maxLength={500} className="input" placeholder="Docente, gestión, temas que cubre…" />
      </div>
      <div>
        <p className="label">Materia <span className="text-ink-3">(opcional, ayuda a que lo encuentren)</span></p>
        <CascadeSelect tree={tree} />
      </div>
      <Alert error={state?.error} ok={state?.ok} />
      <button className="btn" disabled={pending}>{pending ? "Un momento…" : "Publicar pedido"}</button>
    </form>
  );
}

export function ExamForm({ tree }: { tree: CatalogTree }) {
  const { state, nonce, pending, onSubmit } = useManualForm(createExam);
  return (
    <form key={nonce} onSubmit={onSubmit} className="card space-y-4 p-5">
      <h2 className="font-semibold">Agregar un examen</h2>
      <div className="grid gap-3 sm:grid-cols-[1fr_10rem]">
        <div>
          <label className="label" htmlFor="ex-title">Título</label>
          <input id="ex-title" name="title" className="input" required minLength={3} maxLength={100} placeholder="Ej.: Primer parcial de Cálculo I" />
        </div>
        <div>
          <label className="label" htmlFor="ex-date">Fecha</label>
          <input id="ex-date" name="date" type="date" className="input" required />
        </div>
      </div>
      <CascadeSelect tree={tree} />
      <Alert error={state?.error} ok={state?.ok} />
      <button className="btn" disabled={pending}>{pending ? "Un momento…" : "Agregar al calendario"}</button>
    </form>
  );
}
