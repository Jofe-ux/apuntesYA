"use client";

import { useState, useSyncExternalStore } from "react";
import { Check, Link2, MessageCircle, Share2 } from "lucide-react";

/** Compartir un apunte: WhatsApp (lo más usado en Bolivia), menú nativo del celular y copiar enlace. */
export function ShareButtons({ title, path }: { title: string; path: string }) {
  const [copied, setCopied] = useState(false);
  const url = () => new URL(path, window.location.origin).toString();

  function whatsapp() {
    const text = `📚 ${title} — apuntes en ApuntesYA\n${url()}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
  }
  async function native() {
    try {
      await navigator.share({ title, url: url() });
    } catch {
      /* el usuario canceló */
    }
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(url());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* sin permiso de portapapeles */
    }
  }
  // Servidor: false; navegador: según soporte. useSyncExternalStore evita el error de hidratación.
  const canShare = useSyncExternalStore(
    () => () => {},
    () => typeof navigator.share === "function",
    () => false,
  );

  return (
    <div className="space-y-2">
      <button type="button" onClick={whatsapp} className="btn w-full !bg-[#1fa855] hover:!bg-[#178a45]">
        <MessageCircle className="size-4" aria-hidden /> Compartir por WhatsApp
      </button>
      <div className="flex gap-2">
        <button type="button" onClick={copy} className="btn-ghost flex-1">
          {copied ? <Check className="size-4 text-good-ink" aria-hidden /> : <Link2 className="size-4" aria-hidden />}
          {copied ? "¡Copiado!" : "Copiar enlace"}
        </button>
        {canShare && (
          <button type="button" onClick={native} className="btn-ghost" aria-label="Compartir con otras apps">
            <Share2 className="size-4" aria-hidden />
          </button>
        )}
      </div>
    </div>
  );
}
