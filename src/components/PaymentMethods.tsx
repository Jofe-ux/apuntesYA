"use client";

import { useState } from "react";
import { Check, Copy, Landmark, QrCode } from "lucide-react";

export type BankInfo = { name: string; type: string; account: string; holder: string; document: string };

function CopyRow({ label, value }: { label: string; value: string }) {
  const [done, setDone] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setDone(true);
      setTimeout(() => setDone(false), 1800);
    } catch {
      /* sin permiso de portapapeles */
    }
  }
  return (
    <div className="flex items-center justify-between gap-3 py-2.5">
      <div className="min-w-0">
        <p className="text-xs text-ink-2">{label}</p>
        <p className="truncate font-semibold tabular-nums">{value}</p>
      </div>
      <button type="button" onClick={copy} className="btn-ghost !min-h-8 shrink-0 !px-2.5 !py-1 text-xs" aria-label={`Copiar ${label}`}>
        {done ? <Check className="size-3.5 text-good-ink" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
        {done ? "Copiado" : "Copiar"}
      </button>
    </div>
  );
}

/** Muestra los métodos de pago que el administrador activó: QR y/o transferencia bancaria. */
export function PaymentMethods({ qr, bank, amount }: { qr: boolean; bank: BankInfo | null; amount: string }) {
  const methods = [qr && "qr", bank && "bank"].filter(Boolean) as ("qr" | "bank")[];
  const [sel, setSel] = useState<"qr" | "bank">(methods[0] ?? "qr");
  if (methods.length === 0) return null;
  const cur = methods.includes(sel) ? sel : methods[0];
  return (
    <div className="space-y-3">
      {methods.length > 1 && (
        <div role="tablist" aria-label="Método de pago" className="grid grid-cols-2 gap-1.5 rounded-xl bg-subtle p-1">
          {methods.map((m) => {
            const on = m === cur;
            const Icon = m === "qr" ? QrCode : Landmark;
            return (
              <button
                key={m}
                role="tab"
                type="button"
                aria-selected={on}
                onClick={() => setSel(m)}
                className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-all ${on ? "bg-surface shadow-card" : "text-ink-2 hover:text-ink"}`}
              >
                <Icon className="size-4" aria-hidden /> {m === "qr" ? "Pago por QR" : "Transferencia"}
              </button>
            );
          })}
        </div>
      )}

      {cur === "qr" && (
        <div className="space-y-2 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/api/pay-qr" alt="QR de pago" className="mx-auto h-56 w-56 rounded-lg border border-line bg-white object-contain" />
          <p className="text-xs text-ink-2">Escanéalo con la app de tu banco y paga {amount}.</p>
        </div>
      )}

      {cur === "bank" && bank && (
        <div className="divide-y divide-line rounded-xl border border-line bg-surface px-4">
          <CopyRow label="Banco" value={bank.name} />
          <CopyRow label={`Número de cuenta (${bank.type})`} value={bank.account} />
          <CopyRow label="Titular" value={bank.holder} />
          {bank.document && <CopyRow label="CI / NIT" value={bank.document} />}
          <CopyRow label="Monto exacto a transferir" value={amount} />
        </div>
      )}
    </div>
  );
}
