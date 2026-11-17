"use client";

import { useActionState, useState } from "react";
import { Landmark, QrCode } from "lucide-react";
import { savePaymentMethods } from "@/actions/sales";
import type { FormState } from "@/actions/auth";
import { Alert } from "./Alert";
import { SubmitButton } from "./forms";

type Props = {
  instructions: string;
  hasQr: boolean;
  qrEnabled: boolean;
  bankEnabled: boolean;
  bankName: string;
  bankAccountType: string;
  bankAccount: string;
  bankHolder: string;
  bankDocument: string;
};

function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${checked ? "bg-brand" : "bg-line-strong"}`}
    >
      <span className={`absolute left-0.5 top-0.5 size-6 rounded-full bg-white shadow transition-transform ${checked ? "translate-x-5" : ""}`} />
    </button>
  );
}

const BANKS = ["Banco Nacional de Bolivia (BNB)", "Banco Mercantil Santa Cruz", "Banco BISA", "Banco Unión", "Banco Ganadero", "Banco Económico", "Banco Fassil", "Banco Sol", "BCP", "Banco FIE", "Banco Prodem"];

export function PaymentSettingsForm(p: Props) {
  const [state, action] = useActionState<FormState, FormData>(savePaymentMethods, undefined);
  const [qrOn, setQrOn] = useState(p.qrEnabled);
  const [bankOn, setBankOn] = useState(p.bankEnabled);
  const [preview, setPreview] = useState<string | null>(null);

  return (
    <form action={action} className="space-y-5">
      <Alert error={state?.error} ok={state?.ok} />
      <input type="hidden" name="qrEnabled" value={qrOn ? "1" : "0"} />
      <input type="hidden" name="bankEnabled" value={bankOn ? "1" : "0"} />

      {/* QR */}
      <section className="card space-y-4 p-5">
        <div className="flex items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand-ink"><QrCode className="size-5" aria-hidden /></span>
          <div className="min-w-0 flex-1">
            <h2 className="font-semibold">Pago por QR</h2>
            <p className="text-sm text-ink-2">El estudiante escanea tu QR bancario con la app de su banco.</p>
          </div>
          <Switch checked={qrOn} onChange={setQrOn} label="Activar pago por QR" />
        </div>
        {qrOn && (
          <div className="flex flex-wrap items-center gap-4">
            <div className="size-32 shrink-0 overflow-hidden rounded-lg border border-line bg-white">
              {preview || p.hasQr ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={preview ?? "/api/pay-qr"} alt="QR de cobro" className="size-full object-contain" />
              ) : (
                <span className="flex size-full items-center justify-center p-2 text-center text-xs text-ink-3">Sin QR cargado</span>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <label className="label" htmlFor="paymentQr">{p.hasQr ? "Reemplazar QR" : "Subir QR"} <span className="text-ink-3">(PNG/JPG/WebP, máx. 2 MB)</span></label>
              <input
                id="paymentQr"
                name="paymentQr"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="input"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  setPreview((old) => {
                    if (old) URL.revokeObjectURL(old);
                    return f ? URL.createObjectURL(f) : null;
                  });
                }}
              />
              {preview && <p className="mt-1 text-xs text-ink-2">Vista previa del QR nuevo; se guarda al pulsar “Guardar”.</p>}
            </div>
          </div>
        )}
      </section>

      {/* Transferencia */}
      <section className="card space-y-4 p-5">
        <div className="flex items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand-ink"><Landmark className="size-5" aria-hidden /></span>
          <div className="min-w-0 flex-1">
            <h2 className="font-semibold">Transferencia bancaria</h2>
            <p className="text-sm text-ink-2">Los datos de tu cuenta, con botón de copiar para el estudiante.</p>
          </div>
          <Switch checked={bankOn} onChange={setBankOn} label="Activar transferencia bancaria" />
        </div>
        {bankOn && (
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="bankName">Banco</label>
              <input id="bankName" name="bankName" list="banks" defaultValue={p.bankName} className="input" maxLength={60} placeholder="Ej.: Banco Mercantil Santa Cruz" />
              <datalist id="banks">{BANKS.map((b) => <option key={b} value={b} />)}</datalist>
            </div>
            <div>
              <label className="label" htmlFor="bankAccountType">Tipo de cuenta</label>
              <select id="bankAccountType" name="bankAccountType" defaultValue={p.bankAccountType} className="input">
                <option>Caja de ahorro</option>
                <option>Cuenta corriente</option>
              </select>
            </div>
            <div>
              <label className="label" htmlFor="bankAccount">Número de cuenta</label>
              <input id="bankAccount" name="bankAccount" defaultValue={p.bankAccount} className="input" maxLength={40} inputMode="numeric" />
            </div>
            <div>
              <label className="label" htmlFor="bankHolder">Titular</label>
              <input id="bankHolder" name="bankHolder" defaultValue={p.bankHolder} className="input" maxLength={80} />
            </div>
            <div>
              <label className="label" htmlFor="bankDocument">CI / NIT del titular <span className="text-ink-3">(opcional)</span></label>
              <input id="bankDocument" name="bankDocument" defaultValue={p.bankDocument} className="input" maxLength={20} />
            </div>
          </div>
        )}
      </section>

      <section className="card space-y-2 p-5">
        <label className="label" htmlFor="paymentInstructions">Instrucciones para el comprador</label>
        <textarea id="paymentInstructions" name="paymentInstructions" defaultValue={p.instructions} className="input" rows={3} maxLength={500} />
        <p className="text-xs text-ink-2">Se muestran debajo de los datos de pago, junto al comprobante que sube el estudiante.</p>
      </section>

      <SubmitButton>Guardar métodos de pago</SubmitButton>
    </form>
  );
}
