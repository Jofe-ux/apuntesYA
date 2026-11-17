import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getWallet } from "@/lib/wallet";
import { getSettings } from "@/lib/settings";
import { formatBs } from "@/lib/money";
import { WithdrawForm } from "@/components/sales-forms";

export const metadata = { title: "Mi billetera" };

const WSTATUS: Record<string, string> = { PENDING: "En proceso", PAID: "Pagado", REJECTED: "Rechazado" };

export default async function WalletPage() {
  const me = await requireUser();
  const [wallet, settings, sales, withdrawals, purchases] = await Promise.all([
    getWallet(me.id),
    getSettings(),
    db.purchase.findMany({
      where: { status: "PAID", note: { authorId: me.id } },
      orderBy: { resolvedAt: "desc" },
      take: 30,
      include: { note: { select: { id: true, title: true } } },
    }),
    db.withdrawal.findMany({ where: { userId: me.id }, orderBy: { createdAt: "desc" }, take: 20 }),
    db.purchase.findMany({
      where: { buyerId: me.id },
      orderBy: { createdAt: "desc" },
      include: { note: { select: { id: true, title: true } } },
    }),
  ]);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Mi billetera</h1>
        <Link href="/perfil" className="text-sm text-brand-ink hover:underline">← Perfil</Link>
      </div>

      <div className="grid gap-3 sm:grid-cols-4">
        {[
          ["Disponible", wallet.available],
          ["En retiro", wallet.pending],
          ["Ya retirado", wallet.withdrawn],
          ["Total ganado", wallet.earned],
        ].map(([label, v]) => (
          <div key={label as string} className="card p-4">
            <p className="text-xs text-ink-2">{label}</p>
            <p className="text-xl font-bold">{formatBs(v as number)}</p>
          </div>
        ))}
      </div>

      <section className="card space-y-3 p-5">
        <h2 className="font-semibold">Retirar saldo</h2>
        <p className="text-xs text-ink-2">
          Mínimo {formatBs(settings.minWithdrawal)}. Recibes el {settings.authorPercent}% de cada venta confirmada.
        </p>
        <WithdrawForm available={wallet.available} min={settings.minWithdrawal} />
      </section>

      <section className="card p-5">
        <h2 className="mb-2 font-semibold">Mis ventas ({wallet.sales})</h2>
        {sales.length === 0 ? (
          <p className="text-sm text-ink-2">Aún no vendiste apuntes. Súbelos con precio y gana por cada compra.</p>
        ) : (
          <ul className="divide-y divide-line text-sm">
            {sales.map((s) => (
              <li key={s.id} className="flex justify-between gap-2 py-2">
                <Link href={`/apuntes/${s.note.id}`} className="truncate hover:text-brand-ink">{s.note.title}</Link>
                <span className="shrink-0 text-good-ink">+{formatBs(s.authorShare)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {withdrawals.length > 0 && (
        <section className="card p-5">
          <h2 className="mb-2 font-semibold">Mis retiros</h2>
          <ul className="divide-y divide-line text-sm">
            {withdrawals.map((w) => (
              <li key={w.id} className="flex flex-wrap justify-between gap-2 py-2">
                <span>{formatBs(w.amount)} · {w.createdAt.toLocaleDateString("es-BO")}</span>
                <span className="text-ink-2">{WSTATUS[w.status]}{w.status === "REJECTED" && w.note ? ` — ${w.note}` : ""}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {purchases.length > 0 && (
        <section className="card p-5">
          <h2 className="mb-2 font-semibold">Mis compras</h2>
          <ul className="divide-y divide-line text-sm">
            {purchases.map((p) => (
              <li key={p.id} className="flex flex-wrap justify-between gap-2 py-2">
                <Link href={`/apuntes/${p.note.id}`} className="truncate hover:text-brand-ink">{p.note.title}</Link>
                <span className="text-ink-2">{formatBs(p.amount)} · {WSTATUS[p.status]}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
