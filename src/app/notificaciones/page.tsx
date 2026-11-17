import { Award, Banknote, Bell, CalendarDays, CheckCircle2, Download, FileText, LifeBuoy, Star, UserPlus, Wallet, XCircle } from "lucide-react";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { markAllRead, openNotification } from "@/actions/community";
import { timeAgo } from "@/lib/time";
import { EmptyState, PageHeader } from "@/components/ui";

export const metadata = { title: "Notificaciones" };

const ICONS: Record<string, typeof Bell> = {
  NOTE_APPROVED: CheckCircle2,
  NOTE_REJECTED: XCircle,
  NEW_NOTE: FileText,
  REVIEW: Star,
  FOLLOW: UserPlus,
  DOWNLOADS: Download,
  BADGE: Award,
  REQUEST_DONE: LifeBuoy,
  PAYMENT: Wallet,
  PAYOUT: Banknote,
  EXAM: CalendarDays,
};

export default async function Notifications() {
  const me = await requireUser();
  const items = await db.notification.findMany({ where: { userId: me.id }, orderBy: { createdAt: "desc" }, take: 60 });
  const unread = items.filter((n) => !n.read).length;

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Notificaciones"
        description={unread ? `Tienes ${unread} sin leer.` : "Estás al día."}
        actions={
          unread > 0 ? (
            <form action={markAllRead}>
              <button className="btn-ghost">Marcar todo como leído</button>
            </form>
          ) : undefined
        }
      />
      {items.length === 0 ? (
        <EmptyState icon={Bell} title="Aún no tienes notificaciones">
          Te avisaremos cuando aprueben tus apuntes, te valoren, te sigan o respondan tus pedidos.
        </EmptyState>
      ) : (
        <ul className="card divide-y divide-line overflow-hidden">
          {items.map((n) => {
            const Icon = ICONS[n.type] ?? Bell;
            return (
              <li key={n.id}>
                <form action={openNotification.bind(null, n.id)}>
                  <button className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-hover ${n.read ? "" : "bg-brand-soft/60"}`}>
                    <span className={`mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full ${n.read ? "bg-subtle text-ink-2" : "bg-brand text-on-brand"}`}>
                      <Icon className="size-[18px]" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium">{n.title}</span>
                      {n.body && <span className="block truncate text-sm text-ink-2">{n.body}</span>}
                    </span>
                    <span className="shrink-0 text-xs text-ink-3">{timeAgo(n.createdAt)}</span>
                  </button>
                </form>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
