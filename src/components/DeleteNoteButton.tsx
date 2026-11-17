"use client";

import { Trash2 } from "lucide-react";
import { deleteOwnNote } from "@/actions/notes";

/** Eliminar es irreversible (borra también los archivos): pide confirmación antes de enviar. */
export function DeleteNoteButton({ noteId, title }: { noteId: string; title: string }) {
  return (
    <form
      action={deleteOwnNote.bind(null, noteId)}
      onSubmit={(e) => {
        if (!window.confirm(`¿Eliminar “${title}”? Se borrarán sus archivos y no se puede deshacer.`)) e.preventDefault();
      }}
    >
      <button className="btn-danger" aria-label={`Eliminar ${title}`}>
        <Trash2 className="size-3.5" aria-hidden /> Eliminar
      </button>
    </form>
  );
}
