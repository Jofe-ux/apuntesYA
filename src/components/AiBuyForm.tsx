"use client";

import { useActionState } from "react";
import { buyAiItem } from "@/actions/aistore";
import type { FormState } from "@/actions/auth";
import { Alert } from "./Alert";
import { SubmitButton } from "./forms";

export function AiBuyForm({ kind, itemId }: { kind: "CREDITS" | "PLAN"; itemId: string }) {
  const [state, action] = useActionState<FormState, FormData>(buyAiItem, undefined);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="itemId" value={itemId} />
      <Alert error={state?.error} ok={state?.ok} />
      {!state?.ok && (
        <>
          <div>
            <label className="label" htmlFor="ai-receipt">Captura o PDF del comprobante <span className="text-ink-3">(máx. 5 MB)</span></label>
            <input id="ai-receipt" name="receipt" type="file" accept="image/png,image/jpeg,image/webp,application/pdf" className="input" required />
          </div>
          <div>
            <label className="label" htmlFor="ai-ref">Nº de transacción o referencia <span className="text-ink-3">(opcional)</span></label>
            <input id="ai-ref" name="reference" className="input" maxLength={80} />
          </div>
          <SubmitButton>Ya pagué, enviar comprobante</SubmitButton>
        </>
      )}
    </form>
  );
}
