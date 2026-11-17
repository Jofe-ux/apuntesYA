"use client";

import { useActionState, useState, useTransition } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import { login, register, type FormState } from "@/actions/auth";
import { changePassword, logoutEverywhere, updateProfile } from "@/actions/profile";
import { requestPasswordReset, resendVerification, resetPassword } from "@/actions/account";
import { reportNote } from "@/actions/notes";
import { Alert } from "./Alert";
import { CareerPicker } from "./CareerPicker";
import { AvatarPicker } from "./AvatarPicker";
import { IconField, NewPasswordField } from "./AuthFields";
import { Lock, Mail, UserRound } from "lucide-react";

export function SubmitButton({ children, className = "btn" }: { children: React.ReactNode; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} disabled={pending}>
      {pending ? "Un momento…" : children}
    </button>
  );
}

export function LoginForm() {
  const [state, action] = useActionState<FormState, FormData>(login, undefined);
  return (
    <form action={action} className="space-y-5">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">Bienvenido de vuelta</h1>
        <p className="mt-1 text-ink-2">Ingresa para encontrar y compartir apuntes.</p>
      </div>
      <Alert error={state?.error} />
      <IconField id="id" name="id" label="Usuario o correo" icon={UserRound} required autoComplete="username" defaultValue={state?.values?.id} />
      <IconField id="password" name="password" type="password" label="Contraseña" icon={Lock} required autoComplete="current-password" />
      <div className="text-right text-sm">
        <Link href="/recuperar" className="font-medium text-brand-ink hover:underline">¿Olvidaste tu contraseña?</Link>
      </div>
      <SubmitButton className="btn !min-h-12 w-full !text-base">Ingresar</SubmitButton>
      <p className="text-center text-sm text-ink-2">
        ¿No tienes cuenta? <Link href="/registro" className="font-semibold text-brand-ink hover:underline">Regístrate gratis</Link>
      </p>
    </form>
  );
}

export function RegisterForm() {
  const [state, action] = useActionState<FormState, FormData>(register, undefined);
  return (
    <form action={action} className="space-y-5">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">Crea tu cuenta</h1>
        <p className="mt-1 text-ink-2">Gratis y en menos de un minuto.</p>
      </div>
      <Alert error={state?.error} />
      <IconField id="username" name="username" label="Nombre de usuario" icon={UserRound} required minLength={3} maxLength={24} autoComplete="username" defaultValue={state?.values?.username} hint="Minúsculas, números, punto o guion bajo." />
      <IconField id="email" name="email" type="email" label="Correo" icon={Mail} required autoComplete="email" defaultValue={state?.values?.email} />
      <NewPasswordField label="Contraseña" />
      <label className="flex items-start gap-2.5 rounded-lg bg-subtle p-3 text-sm">
        <input type="checkbox" name="terms" required className="mt-1 size-4 accent-[var(--brand)]" />
        <span>
          Acepto los <Link href="/terminos" target="_blank" className="font-medium text-brand-ink hover:underline">Términos y Condiciones</Link> y la{" "}
          <Link href="/privacidad" target="_blank" className="font-medium text-brand-ink hover:underline">Política de Privacidad</Link>.
        </span>
      </label>
      <SubmitButton className="btn !min-h-12 w-full !text-base">Crear cuenta</SubmitButton>
      <p className="text-center text-sm text-ink-2">
        ¿Ya tienes cuenta? <Link href="/login" className="font-semibold text-brand-ink hover:underline">Ingresa</Link>
      </p>
    </form>
  );
}

export function ProfileForm({
  user,
  universities,
  careers,
}: {
  user: { username: string; email: string; phone: string | null; studentId: string | null; universityId: string | null; careerId: string | null; hasAvatar: boolean };
  universities: { id: string; name: string }[];
  careers: { id: string; name: string; universityId: string }[];
}) {
  // Envío manual (sin `action`): React 19 reinicia el formulario tras una acción y vaciaba universidad y carrera
  const [state, setState] = useState<FormState>();
  const [pending, start] = useTransition();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        start(async () => setState(await updateProfile(undefined, fd)));
      }}
      className="card space-y-4 p-5"
    >
      <h2 className="font-semibold">Mis datos</h2>
      <Alert error={state?.error} ok={state?.ok} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label">Nombre de usuario</label>
          <input name="username" defaultValue={user.username} className="input" required />
        </div>
        <div>
          <label className="label">Correo</label>
          <input name="email" type="email" defaultValue={user.email} className="input" required />
        </div>
        <div>
          <label className="label">Teléfono</label>
          <input name="phone" defaultValue={user.phone ?? ""} className="input" inputMode="tel" />
        </div>
        <CareerPicker universities={universities} careers={careers} universityId={user.universityId} careerId={user.careerId} />
        <div>
          <label className="label">Nº de registro universitario <span className="text-ink-3">(opcional)</span></label>
          <input name="studentId" defaultValue={user.studentId ?? ""} className="input" />
        </div>
        <AvatarPicker username={user.username} hasAvatar={user.hasAvatar} />
      </div>
      <button type="submit" className="btn" disabled={pending}>{pending ? "Guardando…" : "Guardar cambios"}</button>
    </form>
  );
}

export function ReportForm({ noteId }: { noteId: string }) {
  const [state, action] = useActionState<FormState, FormData>(reportNote, undefined);
  return (
    <details className="text-sm">
      <summary className="cursor-pointer text-ink-2 hover:text-bad-ink">Reportar este apunte</summary>
      <form action={action} className="mt-2 space-y-2">
        <input type="hidden" name="noteId" value={noteId} />
        <Alert error={state?.error} ok={state?.ok} />
        <textarea name="reason" className="input" rows={2} placeholder="Ej.: contiene material con derechos de autor" required />
        <SubmitButton className="btn-ghost">Enviar reporte</SubmitButton>
      </form>
    </details>
  );
}

export function SecurityForm() {
  const [state, action] = useActionState<FormState, FormData>(changePassword, undefined);
  return (
    <section className="card space-y-4 p-5">
      <h2 className="font-semibold">Seguridad</h2>
      <form action={action} className="space-y-3">
        <Alert error={state?.error} ok={state?.ok} />
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className="label" htmlFor="pw-current">Contraseña actual</label>
            <input id="pw-current" name="current" type="password" className="input" required autoComplete="current-password" />
          </div>
          <div>
            <label className="label" htmlFor="pw-next">Nueva contraseña</label>
            <input id="pw-next" name="next" type="password" className="input" required minLength={8} maxLength={72} autoComplete="new-password" />
          </div>
          <div>
            <label className="label" htmlFor="pw-confirm">Repite la nueva</label>
            <input id="pw-confirm" name="confirm" type="password" className="input" required minLength={8} maxLength={72} autoComplete="new-password" />
          </div>
        </div>
        <SubmitButton>Cambiar contraseña</SubmitButton>
      </form>
      <form action={logoutEverywhere} className="border-t border-line pt-4">
        <p className="mb-2 text-sm text-ink-2">¿Iniciaste sesión en un equipo ajeno? Cierra todas tus sesiones abiertas.</p>
        <button className="btn-ghost">Cerrar sesión en todos los dispositivos</button>
      </form>
    </section>
  );
}

export function ForgotForm() {
  const [state, action] = useActionState<FormState, FormData>(requestPasswordReset, undefined);
  return (
    <form action={action} className="card w-full max-w-sm space-y-4 p-6">
      <h1 className="text-xl font-bold">Recuperar contraseña</h1>
      <p className="text-sm text-ink-2">Escribe el correo de tu cuenta y te enviaremos un enlace para elegir una contraseña nueva.</p>
      <Alert error={state?.error} ok={state?.ok} />
      <div>
        <label className="label" htmlFor="rec-email">Correo</label>
        <input id="rec-email" name="email" type="email" className="input" required autoComplete="email" defaultValue={state?.values?.email} />
      </div>
      <SubmitButton className="btn w-full">Enviar enlace</SubmitButton>
      <p className="text-center text-sm"><Link href="/login" className="text-brand-ink hover:underline">Volver a ingresar</Link></p>
    </form>
  );
}

export function ResetForm({ token }: { token: string }) {
  const [state, action] = useActionState<FormState, FormData>(resetPassword, undefined);
  return (
    <form action={action} className="card w-full max-w-sm space-y-4 p-6">
      <h1 className="text-xl font-bold">Elige una contraseña nueva</h1>
      <input type="hidden" name="token" value={token} />
      <Alert error={state?.error} />
      <div>
        <label className="label" htmlFor="rs-pass">Nueva contraseña</label>
        <input id="rs-pass" name="password" type="password" className="input" required minLength={8} maxLength={72} autoComplete="new-password" />
      </div>
      <div>
        <label className="label" htmlFor="rs-conf">Repítela</label>
        <input id="rs-conf" name="confirm" type="password" className="input" required minLength={8} maxLength={72} autoComplete="new-password" />
      </div>
      <SubmitButton className="btn w-full">Guardar contraseña</SubmitButton>
    </form>
  );
}

export function EmailStatus({ email, verified }: { email: string; verified: boolean }) {
  const [verif, resend] = useActionState<FormState>(resendVerification, undefined);
  return (
    <section className="card space-y-3 p-5">
      <h2 className="font-semibold">Verificación del correo</h2>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-ink-2">{email}</span>
        <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${verified ? "bg-good-soft text-good-ink" : "bg-warn-soft text-warn-ink"}`}>
          {verified ? "Verificado" : "Sin verificar"}
        </span>
      </div>
      {!verified && (
        <form action={resend} className="space-y-2">
          <p className="text-sm text-ink-2">Te enviamos un enlace al registrarte. Si no lo ves, revisa spam o pídelo de nuevo.</p>
          <Alert error={verif?.error} ok={verif?.ok} />
          <SubmitButton className="btn-ghost">Reenviar enlace de verificación</SubmitButton>
        </form>
      )}
    </section>
  );
}
