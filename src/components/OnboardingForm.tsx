"use client";

import { useState, useTransition } from "react";
import { saveOnboarding } from "@/actions/profile";
import type { FormState } from "@/actions/auth";
import { Alert } from "./Alert";
import { CareerPicker } from "./CareerPicker";

type Props = {
  universities: { id: string; name: string }[];
  careers: { id: string; name: string; universityId: string }[];
};

/** Pantalla de bienvenida. Envío manual: así los selectores no se vacían si hay un error. */
export function OnboardingForm({ universities, careers }: Props) {
  const [state, setState] = useState<FormState>();
  const [pending, start] = useTransition();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        start(async () => setState(await saveOnboarding(undefined, fd)));
      }}
      className="card space-y-4 p-5"
    >
      <Alert error={state?.error} />
      <CareerPicker universities={universities} careers={careers} />
      <button className="btn w-full" disabled={pending}>{pending ? "Guardando…" : "Continuar"}</button>
    </form>
  );
}
