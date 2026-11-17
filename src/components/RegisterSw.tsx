"use client";

import { useEffect } from "react";

/** Registra el service worker (solo en producción) para que la web sea instalable. */
export function RegisterSw() {
  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);
  return null;
}
