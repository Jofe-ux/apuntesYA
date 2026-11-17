import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { formatBs } from "@/lib/money";
import { PaymentMethods } from "@/components/PaymentMethods";
import { PurchaseForm } from "@/components/sales-forms";

export const metadata = { title: "Comprar apunte" };

export default async function BuyPage({ params }: PageProps<"/comprar/[id]">) {
  const { id } = await params;
  const me = await requireUser();
  const [note, settings] = await Promise.all([
    db.note.findUnique({ where: { id }, select: { id: true, title: true, price: true, status: true, authorId: true } }),
    getSettings(),
  ]);
  if (!settings.salesEnabled || !note || note.status !== "APPROVED" || note.price <= 0) notFound();
  if (note.authorId === me.id) redirect(`/apuntes/${id}`);

  const purchase = await db.purchase.findUnique({ where: { buyerId_noteId: { buyerId: me.id, noteId: id } } });
  if (purchase?.status === "PAID") redirect(`/apuntes/${id}`);

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <Link href={`/apuntes/${id}`} className="text-sm text-brand-ink hover:underline">← Volver al apunte</Link>
      <h1 className="text-2xl font-bold">Comprar “{note.title}”</h1>

      <div className="card space-y-4 p-5">
        <p className="text-sm text-ink-2">Monto a pagar</p>
        <p className="-mt-3 text-3xl font-bold">{formatBs(note.price)}</p>

        {settings.hasPayment ? (
          <PaymentMethods
            qr={settings.hasQr}
            bank={settings.hasBank ? { name: settings.bankName, type: settings.bankAccountType, account: settings.bankAccount, holder: settings.bankHolder, document: settings.bankDocument } : null}
            amount={formatBs(note.price)}
          />
        ) : (
          <p className="rounded-lg bg-warn-soft px-3 py-2 text-sm text-warn-ink">
            El administrador aún no configuró los métodos de pago. Vuelve más tarde.
          </p>
        )}
        <p className="whitespace-pre-line text-sm text-ink">{settings.paymentInstructions}</p>
        <p className="text-xs text-ink-2">Paga el monto exacto. Un administrador verificará tu comprobante antes de dar acceso.</p>
      </div>

      {purchase?.status === "PENDING" ? (
        <p className="rounded-lg bg-warn-soft px-3 py-2 text-sm text-warn-ink">Ya enviaste un comprobante; está en revisión.</p>
      ) : (
        settings.hasPayment && (
          <div className="card p-5">
            {purchase?.status === "REJECTED" && (
              <p className="mb-3 rounded-lg bg-bad-soft px-3 py-2 text-sm text-bad-ink">Tu pago anterior fue rechazado: {purchase.rejectReason}</p>
            )}
            <PurchaseForm noteId={id} />
          </div>
        )
      )}
    </div>
  );
}
