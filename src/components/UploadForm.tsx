"use client";

import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { createNote } from "@/actions/notes";
import type { CatalogTree } from "@/lib/queries";
import { ACCEPT, ALLOWED, MAX_FILES, MAX_FILE_MB, MAX_TOTAL_MB, extOf, prettySize } from "@/lib/formats";
import { CascadeSelect } from "./CascadeSelect";
import { Alert } from "./Alert";

type Item = { key: string; file: File };

export function UploadForm({
  tree,
  authorPercent,
  salesEnabled,
  request,
}: {
  tree: CatalogTree;
  authorPercent: number;
  salesEnabled: boolean;
  // Si viene de un pedido: se prellenan título y materia
  request?: { id: string; title: string; defaults: { universityId?: string; facultyId?: string; careerId?: string; subjectId?: string } };
}) {
  const [price, setPrice] = useState("");
  const parsed = parseFloat(price.replace(",", "."));
  const priceCents = Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed * 100) : 0;
  const [items, setItems] = useState<Item[]>([]);
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  const picker = useRef<HTMLInputElement>(null);

  function addFiles(list: FileList | null) {
    if (!list) return;
    const next = [...items];
    for (const file of Array.from(list)) {
      if (!(extOf(file.name) in ALLOWED)) return setError(`Formato no permitido: ${file.name}`);
      if (file.size > MAX_FILE_MB * 1024 * 1024) return setError(`${file.name} supera los ${MAX_FILE_MB} MB`);
      next.push({ key: crypto.randomUUID(), file });
    }
    if (next.length > MAX_FILES) return setError(`Máximo ${MAX_FILES} archivos`);
    if (next.reduce((a, i) => a + i.file.size, 0) > MAX_TOTAL_MB * 1024 * 1024)
      return setError(`El total no puede pasar de ${MAX_TOTAL_MB} MB`);
    setError(undefined);
    setItems(next);
    if (picker.current) picker.current.value = "";
  }

  function move(i: number, dir: -1 | 1) {
    const j = i + dir;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[i], next[j]] = [next[j], next[i]];
    setItems(next);
  }

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (items.length === 0) return setError("Sube al menos un archivo");
    const fd = new FormData(e.currentTarget);
    fd.delete("files");
    items.forEach((i) => fd.append("files", i.file)); // el orden de la lista = orden en la web
    setError(undefined);
    start(async () => {
      const res = await createNote(fd); // si todo sale bien, redirige a /mis-apuntes
      if (res?.error) setError(res.error);
    });
  }

  return (
    <form onSubmit={onSubmit} className="card space-y-6 p-5">
      <section className="space-y-3">
        <h2 className="font-semibold">1. ¿De qué materia es?</h2>
        <CascadeSelect tree={tree} allowNew required defaults={request?.defaults} />
      </section>

      <section className="space-y-3">
        <h2 className="font-semibold">2. Información del apunte</h2>
        <div>
          <label className="label" htmlFor="title">Título</label>
          {request && <input type="hidden" name="requestId" value={request.id} />}
          <input id="title" name="title" className="input" defaultValue={request?.title} required minLength={5} maxLength={120} placeholder="Ej.: Resumen de Derivadas — Parcial 1" />
        </div>
        <div>
          <label className="label" htmlFor="description">Descripción</label>
          <textarea id="description" name="description" className="input" rows={4} required minLength={10} maxLength={2000} placeholder="¿Qué temas cubre? ¿De qué gestión/docente es?" />
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="font-semibold">3. Archivos</h2>
        <p className="rounded-lg bg-warn-soft px-3 py-2 text-sm text-warn-ink">
          Todos los archivos deben ser <strong>referentes al título</strong> que escribiste. El <strong>primero de la lista es el principal</strong>:
          su primera página será la vista previa pública. Ordénalos con las flechas.
        </p>
        <input
          ref={picker}
          type="file"
          multiple
          accept={ACCEPT}
          onChange={(e) => addFiles(e.target.files)}
          className="input"
        />
        <p className="text-xs text-ink-2">
          PDF, imágenes, Word, Excel, PowerPoint o TXT · máx. {MAX_FILE_MB} MB por archivo, {MAX_FILES} archivos y {MAX_TOTAL_MB} MB en total.
        </p>
        {items.length > 0 && (
          <ol className="space-y-2">
            {items.map((it, i) => (
              <li key={it.key} className="flex items-center gap-2 rounded-lg border border-line bg-subtle px-3 py-2 text-sm">
                <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${i === 0 ? "bg-brand text-on-brand" : "bg-subtle text-ink-2"}`}>
                  {i === 0 ? "Principal" : i + 1}
                </span>
                <span className="min-w-0 flex-1 truncate">{it.file.name}</span>
                <span className="text-xs text-ink-2">{prettySize(it.file.size)}</span>
                <button type="button" className="btn-ghost !px-2 !py-1" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Subir">↑</button>
                <button type="button" className="btn-ghost !px-2 !py-1" onClick={() => move(i, 1)} disabled={i === items.length - 1} aria-label="Bajar">↓</button>
                <button type="button" className="btn-danger" onClick={() => setItems(items.filter((x) => x.key !== it.key))}>Quitar</button>
              </li>
            ))}
          </ol>
        )}
      </section>

      {salesEnabled && (
      <section className="space-y-2">
        <h2 className="font-semibold">4. Precio</h2>
        <div className="flex items-center gap-2">
          <span className="text-sm text-ink-2">Bs</span>
          <input
            name="price"
            inputMode="decimal"
            className="input !w-32"
            placeholder="0 = gratis"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
          />
        </div>
        <p className="text-xs text-ink-2">
          {priceCents > 0
            ? `Tú recibes Bs ${((priceCents * authorPercent) / 10000).toFixed(2)} por cada venta (${authorPercent}%); la plataforma retiene el ${100 - authorPercent}%. Los compradores verán solo la primera página hasta pagar.`
            : "Déjalo vacío o en 0 para compartirlo gratis."}
        </p>
      </section>
      )}

      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" name="rights" className="mt-1" required />
        <span>
          Confirmo que este contenido es mío o tengo derecho a compartirlo, que no infringe derechos de autor y que cumple los{" "}
          <Link href="/terminos" target="_blank" className="font-medium text-brand-ink hover:underline">Términos y Condiciones</Link>.
        </span>
      </label>

      <Alert error={error} />
      <div className="flex items-center gap-3">
        <button className="btn" disabled={pending}>{pending ? "Subiendo…" : "Enviar para revisión"}</button>
        <span className="text-xs text-ink-2">Un moderador lo revisará antes de publicarlo.</span>
      </div>
    </form>
  );
}
