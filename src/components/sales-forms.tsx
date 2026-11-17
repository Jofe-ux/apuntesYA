"use client";

import { useActionState } from "react";
import { createPurchase, requestWithdrawal, saveSettings } from "@/actions/sales";
import type { FormState } from "@/actions/auth";
import { Alert } from "./Alert";
import { SubmitButton } from "./forms";

export function PurchaseForm({ noteId }: { noteId: string }) {
  const [state, action] = useActionState<FormState, FormData>(createPurchase, undefined);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="noteId" value={noteId} />
      <Alert error={state?.error} ok={state?.ok} />
      {!state?.ok && (
        <>
          <div>
            <label className="label">Captura o PDF del comprobante <span className="text-ink-3">(máx. 5 MB)</span></label>
            <input name="receipt" type="file" accept="image/png,image/jpeg,image/webp,application/pdf" className="input" required />
          </div>
          <div>
            <label className="label">Nº de transacción o referencia <span className="text-ink-3">(opcional)</span></label>
            <input name="reference" className="input" maxLength={80} />
          </div>
          <SubmitButton>Ya pagué, enviar comprobante</SubmitButton>
        </>
      )}
    </form>
  );
}

export function WithdrawForm({ available, min }: { available: number; min: number }) {
  const [state, action] = useActionState<FormState, FormData>(requestWithdrawal, undefined);
  const disabled = available < min;
  return (
    <form action={action} className="space-y-3">
      <Alert error={state?.error} ok={state?.ok} />
      <div className="grid gap-3 sm:grid-cols-[10rem_1fr]">
        <div>
          <label className="label">Monto (Bs)</label>
          <input name="amount" inputMode="decimal" className="input" placeholder="50.00" required disabled={disabled} defaultValue={state?.values?.amount} />
        </div>
        <div>
          <label className="label">¿Dónde te pagamos?</label>
          <input name="payout" className="input" placeholder="Ej.: Banco Unión, cta. 1234567, a nombre de Juan Pérez" required minLength={6} maxLength={300} disabled={disabled} defaultValue={state?.values?.payout} />
        </div>
      </div>
      <SubmitButton>Solicitar retiro</SubmitButton>
      {disabled && <p className="text-xs text-ink-2">Necesitas al menos el monto mínimo disponible para retirar.</p>}
    </form>
  );
}

export function SettingsForm({
  authorPercent,
  minWithdrawal,
}: {
  authorPercent: number;
  minWithdrawal: number;
}) {
  const [state, action] = useActionState<FormState, FormData>(saveSettings, undefined);
  return (
    <form action={action} className="card space-y-4 p-5">
      <h2 className="font-semibold">Reparto con autores</h2>
      <Alert error={state?.error} ok={state?.ok} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label">% de cada venta para el autor</label>
          <input name="authorPercent" type="number" min={0} max={100} defaultValue={authorPercent} className="input" required />
          <p className="mt-1 text-xs text-ink-2">La plataforma se queda con el resto. Aplica solo a compras nuevas.</p>
        </div>
        <div>
          <label className="label">Retiro mínimo (Bs)</label>
          <input name="minWithdrawal" defaultValue={(minWithdrawal / 100).toFixed(2)} className="input" required />
        </div>
      </div>
      <SubmitButton>Guardar ajustes</SubmitButton>
    </form>
  );
}
