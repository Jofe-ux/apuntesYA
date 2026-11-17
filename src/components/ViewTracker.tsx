"use client";

import { useEffect } from "react";

/** Avisa al servidor que se abrió el apunte; el servidor decide si cuenta (1 vista por cuenta o dispositivo al día). */
export function ViewTracker({ noteId }: { noteId: string }) {
  useEffect(() => {
    fetch(`/api/view/${noteId}`, { method: "POST", keepalive: true }).catch(() => {});
  }, [noteId]);
  return null;
}
