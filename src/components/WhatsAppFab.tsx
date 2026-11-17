import { MessageCircle } from "lucide-react";

/** Botón flotante de consultas por WhatsApp (reemplaza el indicador de desarrollo de Next). */
export function WhatsAppFab({ number }: { number: string }) {
  const href = `https://wa.me/${number}?text=${encodeURIComponent("Hola, tengo una consulta sobre ApuntesYA 👋")}`;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Consultas por WhatsApp"
      className="group fixed bottom-4 right-4 z-40 flex items-center gap-2 rounded-full bg-[#1fa855] p-3.5 text-white shadow-lg transition-transform hover:scale-105 hover:bg-[#178a45] focus-visible:outline-2 focus-visible:outline-offset-2 sm:bottom-6 sm:right-6"
    >
      <MessageCircle className="size-6" aria-hidden />
      <span className="hidden pr-1 text-sm font-semibold group-hover:inline">¿Dudas? Escríbenos</span>
    </a>
  );
}
