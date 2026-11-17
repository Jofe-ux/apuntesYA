import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { mailProvider } from "@/lib/mail";
import { MailTestForm } from "@/components/MailTestForm";

export const metadata = { title: "Correo" };

const LABEL = { brevo: "Brevo (API HTTPS)", resend: "Resend (API HTTPS)", smtp: "SMTP", none: "Ninguno" } as const;

export default async function MailAdmin() {
  await requireAdmin();
  const provider = mailProvider();
  const port = Number(process.env.SMTP_PORT ?? 587);
  const onRender = !!process.env.RENDER;
  // Render (plan gratis) bloquea estos puertos de salida: el correo por SMTP "se pierde" sin error visible
  const smtpBlocked = provider === "smtp" && onRender && [25, 465, 587].includes(port);
  const user = process.env.SMTP_USER ?? "";
  const maskedUser = user ? user.replace(/^(.{2}).*(@.*)$/, "$1•••$2") : "—";

  return (
    <div className="max-w-3xl space-y-4">
      <h1 className="sr-only">Correo</h1>
      {provider === "none" && (
        <p className="flex items-start gap-2 rounded-xl border border-bad/40 bg-bad-soft px-4 py-3 text-sm text-bad-ink">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden /> No hay proveedor de correo configurado: nadie recibe el enlace de verificación. Define <code>BREVO_API_KEY</code> (recomendado en Render gratis) o las variables <code>SMTP_*</code>.
        </p>
      )}
      {smtpBlocked && (
        <p className="flex items-start gap-2 rounded-xl border border-warn/40 bg-warn-soft px-4 py-3 text-sm text-warn-ink">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span>
            Estás usando SMTP por el puerto {port} desde Render. <strong>Render gratis bloquea los puertos 25, 465 y 587</strong>, por eso los correos no llegan. Soluciones: usar <code>BREVO_API_KEY</code> (gratis, por HTTPS) o pasar a una instancia de pago.
          </span>
        </p>
      )}

      <section className="card space-y-3 p-5">
        <h2 className="flex items-center gap-2 font-semibold">
          {provider !== "none" && !smtpBlocked && <CheckCircle2 className="size-4 text-good-ink" aria-hidden />} Configuración actual
        </h2>
        <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
          <div><dt className="text-ink-2">Proveedor</dt><dd className="font-medium">{LABEL[provider]}</dd></div>
          <div><dt className="text-ink-2">Remitente (MAIL_FROM)</dt><dd className="break-all font-medium">{process.env.MAIL_FROM ?? "no definido"}</dd></div>
          {provider === "smtp" && (
            <>
              <div><dt className="text-ink-2">Servidor SMTP</dt><dd className="font-medium">{process.env.SMTP_HOST}:{port}</dd></div>
              <div><dt className="text-ink-2">Usuario</dt><dd className="font-medium">{maskedUser}</dd></div>
            </>
          )}
          <div><dt className="text-ink-2">Dirección de la web (APP_URL)</dt><dd className="break-all font-medium">{process.env.APP_URL ?? "no definida"}</dd></div>
        </dl>
      </section>

      <section className="card p-5">
        <MailTestForm />
        <p className="mt-3 text-xs text-ink-2">Si falla, el mensaje de error dice el motivo exacto (por ejemplo, tiempo agotado = puerto bloqueado; 401 = clave inválida).</p>
      </section>
    </div>
  );
}
