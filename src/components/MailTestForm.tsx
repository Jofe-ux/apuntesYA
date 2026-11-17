"use client";

import { useActionState } from "react";
import { Send } from "lucide-react";
import { sendTestMail } from "@/actions/mailtest";
import type { FormState } from "@/actions/auth";
import { Alert } from "./Alert";
import { SubmitButton } from "./forms";

export function MailTestForm() {
  const [state, action] = useActionState<FormState, FormData>(sendTestMail, undefined);
  return (
    <form action={action} className="space-y-3">
      <Alert error={state?.error} ok={state?.ok} />
      <label className="label" htmlFor="to">Enviar un correo de prueba a</label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input id="to" name="to" type="email" required className="input" placeholder="un.correo@estudiantes.upsa.edu.bo" />
        <SubmitButton className="btn shrink-0"><Send className="size-4" aria-hidden /> Enviar prueba</SubmitButton>
      </div>
    </form>
  );
}
