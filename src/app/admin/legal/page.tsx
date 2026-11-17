import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { getLegal } from "@/lib/legal";
import { DEFAULT_PRIVACY, DEFAULT_TERMS } from "@/lib/legal-defaults";
import { saveLegal } from "@/actions/admin";
import { db } from "@/lib/db";

export const metadata = { title: "Textos legales" };

export default async function AdminLegal() {
  await requireAdmin();
  const [s, legal, accepted, total] = await Promise.all([
    getSettings(),
    getLegal(),
    db.user.count({ where: { termsAcceptedAt: { not: null } } }),
    db.user.count(),
  ]);
  const terms = s.termsContent.trim() || DEFAULT_TERMS;
  const privacy = s.privacyContent.trim() || DEFAULT_PRIVACY;
  const usingTemplate = (c: string) => !c.trim();

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Textos legales</h1>

      <p className="rounded-lg bg-warn-soft px-3 py-2 text-sm text-warn-ink">
        Las plantillas son una base orientativa, <strong>no asesoría legal</strong>. Pídele a un abogado que las revise y las adapte a tu caso antes de lanzar.
      </p>

      {!s.contactEmail && (
        <p role="alert" className="rounded-lg bg-bad-soft px-3 py-2 text-sm text-bad-ink">
          Aún no definiste el <strong>correo de contacto</strong>: los textos dicen “nuestro correo de contacto” sin dirección. Complétalo abajo antes de lanzar (es el correo al que escribirán por reclamos de derechos de autor y datos personales).
        </p>
      )}

      <div className="flex flex-wrap gap-3 text-sm">
        <Link href="/terminos" target="_blank" className="btn-ghost">Ver Términos ↗</Link>
        <Link href="/privacidad" target="_blank" className="btn-ghost">Ver Privacidad ↗</Link>
        <span className="self-center text-ink-2">
          Versión: {legal.date} · Han aceptado {accepted} de {total} usuarios
        </span>
      </div>

      <form action={saveLegal} className="card space-y-5 p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="legalName">Nombre del titular</label>
            <input id="legalName" name="legalName" defaultValue={s.legalName} className="input" maxLength={80} />
            <p className="mt-1 text-xs text-ink-2">Reemplaza <code>{"{{nombre}}"}</code> en los textos.</p>
          </div>
          <div>
            <label className="label" htmlFor="contactEmail">Correo de contacto y reclamos</label>
            <input id="contactEmail" name="contactEmail" type="email" defaultValue={s.contactEmail} placeholder="contacto@tudominio.com" className="input" maxLength={120} />
            <p className="mt-1 text-xs text-ink-2">Reemplaza <code>{"{{correo}}"}</code>. Es público: usa uno que quieras mostrar.</p>
          </div>
        </div>

        <div>
          <label className="label" htmlFor="termsContent">Términos y Condiciones {usingTemplate(s.termsContent) && <span className="text-ink-3">(usando la plantilla)</span>}</label>
          <textarea id="termsContent" name="termsContent" defaultValue={terms} rows={18} className="input font-mono !text-xs" />
          <label className="mt-2 flex items-center gap-2 text-xs text-ink-2">
            <input type="checkbox" name="resetTerms" /> Restaurar la plantilla original (descarta mis cambios)
          </label>
        </div>

        <div>
          <label className="label" htmlFor="privacyContent">Política de Privacidad {usingTemplate(s.privacyContent) && <span className="text-ink-3">(usando la plantilla)</span>}</label>
          <textarea id="privacyContent" name="privacyContent" defaultValue={privacy} rows={18} className="input font-mono !text-xs" />
          <label className="mt-2 flex items-center gap-2 text-xs text-ink-2">
            <input type="checkbox" name="resetPrivacy" /> Restaurar la plantilla original (descarta mis cambios)
          </label>
        </div>

        <div className="rounded-lg bg-subtle p-3 text-xs text-ink-2">
          <p className="mb-1 font-medium text-ink">Formato</p>
          <p>
            <code># Título</code> crea una sección · <code>- texto</code> crea una viñeta · una línea en blanco separa párrafos ·{" "}
            <code>{"{{nombre}}"}</code>, <code>{"{{correo}}"}</code> y <code>{"{{fecha}}"}</code> se reemplazan solos. No se admite HTML.
          </p>
          <p className="mt-1">Al guardar un cambio, la fecha se actualiza y los usuarios verán un aviso para aceptar de nuevo desde su perfil.</p>
        </div>

        <button className="btn">Guardar textos</button>
      </form>
    </div>
  );
}
