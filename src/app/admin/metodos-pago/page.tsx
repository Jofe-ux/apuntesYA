import { requireAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { PaymentSettingsForm } from "@/components/PaymentSettingsForm";
import { PaymentMethods } from "@/components/PaymentMethods";

export const metadata = { title: "Métodos de pago" };

export default async function PaymentMethodsPage() {
  await requireAdmin();
  const s = await getSettings();
  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="space-y-4">
        <h1 className="sr-only">Métodos de pago</h1>
        {!s.hasPayment && (
          <p className="rounded-xl border border-warn/40 bg-warn-soft px-4 py-3 text-sm text-warn-ink">
            Todavía no hay ningún método de pago listo. Sin él, nadie puede comprar aunque la venta esté activada.
          </p>
        )}
        {s.hasPayment && !s.aiSalesEnabled && !s.salesEnabled && (
          <p className="rounded-xl border border-warn/40 bg-warn-soft px-4 py-3 text-sm text-warn-ink">
            Tus métodos de pago están listos, pero las ventas están apagadas: los estudiantes solo verán los datos de pago cuando actives la venta de apuntes (Ventas y ganancias) o de créditos y planes de IA (Admin → IA).
          </p>
        )}
        <PaymentSettingsForm
          instructions={s.paymentInstructions}
          hasQr={!!s.paymentQr}
          qrEnabled={s.qrEnabled}
          bankEnabled={s.bankEnabled}
          bankName={s.bankName}
          bankAccountType={s.bankAccountType}
          bankAccount={s.bankAccount}
          bankHolder={s.bankHolder}
          bankDocument={s.bankDocument}
        />
      </div>
      <aside className="space-y-3 xl:sticky xl:top-24 xl:self-start">
        <h2 className="font-semibold">Así lo verá el estudiante</h2>
        <div className="card space-y-3 p-4">
          <p className="text-sm text-ink-2">Monto a pagar</p>
          <p className="-mt-2 text-2xl font-bold">Bs 10,00</p>
          {s.hasPayment ? (
            <PaymentMethods
              qr={s.hasQr}
              bank={s.hasBank ? { name: s.bankName, type: s.bankAccountType, account: s.bankAccount, holder: s.bankHolder, document: s.bankDocument } : null}
              amount="Bs 10,00"
            />
          ) : (
            <p className="text-sm text-ink-3">Guarda tus datos para ver la vista previa.</p>
          )}
          <p className="whitespace-pre-line text-sm">{s.paymentInstructions}</p>
        </div>
      </aside>
    </div>
  );
}
