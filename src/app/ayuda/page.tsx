import { MessageCircle } from "lucide-react";
import { PageHeader } from "@/components/ui";

export const metadata = { title: "Ayuda", description: "Preguntas frecuentes sobre ApuntesYA." };

const FAQ = [
  ["¿Cómo subo un apunte?", "Crea tu cuenta, pulsa “Subir apunte”, elige universidad, carrera y materia, y adjunta tus archivos (PDF, fotos, Word, Excel o PowerPoint). Un moderador lo revisa y lo publica."],
  ["¿Es gratis?", "Descargar y subir apuntes es gratis por ahora. Más adelante, algunos autores podrán ponerle precio a sus apuntes."],
  ["¿Qué es “Estudia con IA”?", "Es un resumen, un quiz y tarjetas de estudio generados con IA a partir de un apunte. Tienes consultas gratis cada día y puedes elegir entre varios motores de IA (Gemini, Groq o DeepSeek)."],
  ["¿Cómo compro créditos o un plan de IA?", "Entra a “IA y créditos”, elige un paquete o plan, paga por QR y sube tu comprobante. Confirmamos el pago y se acredita."],
  ["No me llegó el correo de verificación", "Revisa la carpeta de spam. También puedes pedir otro desde Mi perfil."],
  ["¿Puedo instalar ApuntesYA en mi celular?", "Sí. Abre la web en Chrome y elige “Instalar app” o “Añadir a pantalla de inicio”."],
  ["Un apunte tiene contenido que no debería estar", "Usa “Reportar este apunte” en su página y un moderador lo revisará."],
];

export default function Help() {
  const wa = (process.env.WHATSAPP_NUMBER ?? "59167582749").replace(/\D/g, "");
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title="Ayuda" description="Respuestas rápidas. Si no encuentras la tuya, escríbenos." />
      <div className="space-y-2">
        {FAQ.map(([q, a]) => (
          <details key={q} className="card group p-4">
            <summary className="cursor-pointer font-medium">{q}</summary>
            <p className="mt-2 text-sm text-ink-2">{a}</p>
          </details>
        ))}
      </div>
      <a href={`https://wa.me/${wa}?text=${encodeURIComponent("Hola, tengo una consulta sobre ApuntesYA 👋")}`} target="_blank" rel="noopener noreferrer" className="btn inline-flex !bg-[#1fa855] hover:!bg-[#178a45]">
        <MessageCircle className="size-4" aria-hidden /> Consultar por WhatsApp
      </a>
    </div>
  );
}
