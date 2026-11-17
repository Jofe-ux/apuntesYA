import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { formatBs } from "@/lib/money";
import { PaymentMethods } from "@/components/PaymentMethods";
import { AiBuyForm } from "@/components/AiBuyForm";

export const metadata = { title: "Comprar IA" };

export default async function BuyAi({ params }: PageProps<"/creditos/[tipo]/[id]">) {
  const { tipo, id } = await params;
  await requireUser();
  const settings = await getSettings();
  if (!settings.aiSalesEnabled || (tipo !== "plan" && tipo !== "paquete")) notFound();

  const item =
    tipo === "plan"
      ? await db.aiPlan.findFirst({ where: { id, active: true } })
      : await db.aiPack.findFirst({ where: { id, active: true } });
  if (!item) notFound();

  const detail =
    tipo === "plan" && "dailyLimit" in item
      ? `${item.dailyLimit} consultas por día durante ${item.days} días`
      : "credits" in item
        ? `${item.credits} consultas que no vencen`
        : "";

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <Link href="/creditos" className="text-sm text-brand-ink hover:underline">← Volver a IA y créditos</Link>
      <h1 className="text-2xl font-bold">{tipo === "plan" ? "Plan" : "Créditos"} “{item.name}”</h1>

      <div className="card space-y-4 p-5">
        <div>
          <p className="text-sm text-ink-2">{detail}</p>
          <p className="mt-1 text-3xl font-bold">{formatBs(item.price)}</p>
        </div>
        {settings.hasPayment ? (
          <PaymentMethods
            qr={settings.hasQr}
            bank={settings.hasBank ? { name: settings.bankName, type: settings.bankAccountType, account: settings.bankAccount, holder: settings.bankHolder, document: settings.bankDocument } : null}
            amount={formatBs(item.price)}
          />
        ) : (
          <p className="rounded-lg bg-warn-soft px-3 py-2 text-sm text-warn-ink">
            El administrador aún no configuró los métodos de pago. Vuelve más tarde.
          </p>
        )}
        <p className="whitespace-pre-line text-sm">{settings.paymentInstructions}</p>
        <p className="text-xs text-ink-2">Paga el monto exacto. Un administrador verificará tu comprobante y se activará tu compra. Los créditos y planes no son reembolsables.</p>
      </div>

      {settings.hasPayment && (
        <div className="card p-5">
          <AiBuyForm kind={tipo === "plan" ? "PLAN" : "CREDITS"} itemId={id} />
        </div>
      )}
    </div>
  );
}
