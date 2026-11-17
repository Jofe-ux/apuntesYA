import Link from "next/link";
import { CalendarClock, Coins, Search, ShieldCheck, ShieldHalf, UserRound } from "lucide-react";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { grantAiCredits, setUserRole, toggleUserActive } from "@/actions/admin";
import { cancelAiPlan, grantAiPlan } from "@/actions/aistore";
import { Avatar } from "@/components/Avatar";

const ROLES = [
  { key: "", label: "Todos", hue: 255 },
  { key: "STUDENT", label: "Estudiantes", hue: 200 },
  { key: "MODERATOR", label: "Moderadores", hue: 75 },
  { key: "ADMIN", label: "Admins", hue: 300 },
];
const ROLE_BADGE: Record<string, { label: string; hue: number; icon: typeof UserRound }> = {
  STUDENT: { label: "Estudiante", hue: 200, icon: UserRound },
  MODERATOR: { label: "Moderador", hue: 75, icon: ShieldHalf },
  ADMIN: { label: "Admin", hue: 300, icon: ShieldCheck },
};

export default async function AdminUsers({ searchParams }: PageProps<"/admin/usuarios">) {
  const me = await requireAdmin();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 40) : "";
  const rol = typeof sp.rol === "string" && ROLES.some((r) => r.key === sp.rol) ? sp.rol : "";

  const [users, groups, plans] = await Promise.all([
    db.user.findMany({
      where: { ...(rol ? { role: rol } : {}), ...(q ? { OR: [{ username: { contains: q, mode: "insensitive" } }, { email: { contains: q, mode: "insensitive" } }] } : {}) },
      orderBy: { createdAt: "desc" },
      take: 200,
      include: { university: { select: { name: true, shortName: true } }, _count: { select: { notes: true } } },
    }),
    db.user.groupBy({ by: ["role"], _count: { _all: true } }),
    db.aiPlan.findMany({ orderBy: [{ active: "desc" }, { position: "asc" }, { price: "asc" }] }),
  ]);
  const now = new Date();
  const total = groups.reduce((a, g) => a + g._count._all, 0);
  const countOf = (k: string) => (k ? (groups.find((g) => g.role === k)?._count._all ?? 0) : total);

  return (
    <div className="space-y-4">
      <h1 className="sr-only">Usuarios</h1>

      <div className="flex flex-wrap items-center gap-2">
        {ROLES.map((r) => {
          const on = r.key === rol;
          return (
            <Link
              key={r.key}
              href={`/admin/usuarios?${new URLSearchParams({ ...(r.key ? { rol: r.key } : {}), ...(q ? { q } : {}) })}`}
              style={{ ["--h" as string]: r.hue }}
              aria-current={on ? "page" : undefined}
              className={`tone inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-all hover:-translate-y-px ${on ? "tone-soft tone-ring border-transparent font-semibold" : "border-line bg-surface text-ink-2 hover:bg-hover"}`}
            >
              {r.label} <span className="rounded-full bg-black/10 px-1.5 text-xs dark:bg-white/10">{countOf(r.key)}</span>
            </Link>
          );
        })}
        <form action="/admin/usuarios" className="relative ml-auto w-full sm:w-64">
          {rol && <input type="hidden" name="rol" value={rol} />}
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-3" aria-hidden />
          <input name="q" defaultValue={q} placeholder="Buscar usuario o correo" aria-label="Buscar usuario o correo" className="input !pl-9" />
        </form>
      </div>

      {users.length === 0 && <p className="card p-8 text-center text-ink-2">No hay usuarios con ese filtro.</p>}
      <ul className="grid gap-3 lg:grid-cols-2">
        {users.map((u) => {
          const b = ROLE_BADGE[u.role] ?? ROLE_BADGE.STUDENT;
          const Icon = b.icon;
          return (
            <li key={u.id} className={`card lift space-y-3 p-4 ${u.active ? "" : "opacity-70"}`}>
              <div className="flex items-center gap-3">
                <Avatar username={u.username} hasAvatar={!!u.avatar} size={44} />
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 font-semibold">
                    @{u.username}
                    <span style={{ ["--h" as string]: b.hue }} className="tone tone-soft inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold">
                      <Icon className="size-3" aria-hidden /> {u.id === me.id ? `${b.label} (tú)` : b.label}
                    </span>
                    {!u.active && <span className="rounded-full bg-bad-soft px-2 py-0.5 text-[11px] font-semibold text-bad-ink">Suspendido</span>}
                  </p>
                  <p className="truncate text-xs text-ink-2">{u.email}</p>
                  <p className="truncate text-xs text-ink-3">
                    {u.university ? (u.university.shortName ?? u.university.name) : "Sin universidad"} · {u._count.notes} apuntes · alta {u.createdAt.toLocaleDateString("es-BO")}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3">
                {u.id !== me.id && (
                  <form action={setUserRole.bind(null, u.id)} className="flex gap-1">
                    <select name="role" defaultValue={u.role} aria-label={`Rol de ${u.username}`} className="input !w-auto !py-1">
                      <option value="STUDENT">Estudiante</option>
                      <option value="MODERATOR">Moderador</option>
                      <option value="ADMIN">Admin</option>
                    </select>
                    <button className="btn-ghost !min-h-8 !py-1">Cambiar</button>
                  </form>
                )}
                <form action={grantAiCredits.bind(null, u.id)} className="flex items-center gap-1">
                  <span className="inline-flex items-center gap-1 rounded-lg bg-subtle px-2 py-1 text-xs font-semibold tabular-nums" title="Créditos de IA"><Coins className="size-3.5 text-brand-ink" aria-hidden /> {u.aiCredits}</span>
                  <input name="credits" type="number" placeholder="+10 / -5" title="Positivo da créditos; negativo los quita" aria-label={`Dar o quitar créditos de IA a ${u.username}`} className="input !w-24 !py-1" />
                  <button className="btn-ghost !min-h-8 !py-1">Aplicar</button>
                </form>
                {u.id !== me.id && (
                  <form action={toggleUserActive.bind(null, u.id)} className="ml-auto">
                    <button className={u.active ? "btn-danger" : "btn-ghost !min-h-8 !py-1 text-xs"}>{u.active ? "Suspender" : "Reactivar"}</button>
                  </form>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3 text-xs">
                {u.aiPlanUntil && u.aiPlanUntil > now ? (
                  <>
                    <span className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-2.5 py-1 font-semibold text-brand-ink">
                      <CalendarClock className="size-3.5" aria-hidden /> Plan: {u.aiPlanDaily}/día hasta el {u.aiPlanUntil.toLocaleDateString("es-BO", { day: "numeric", month: "short" })}
                    </span>
                    <form action={cancelAiPlan.bind(null, u.id)}><button className="btn-danger">Cancelar plan</button></form>
                  </>
                ) : (
                  <span className="text-ink-3">Sin plan activo</span>
                )}
                {plans.length > 0 && (
                  <form action={grantAiPlan.bind(null, u.id)} className="ml-auto flex items-center gap-1">
                    <select name="planId" aria-label={`Plan para ${u.username}`} className="input !w-auto !py-1">
                      {plans.map((p) => <option key={p.id} value={p.id}>{p.name} · {p.dailyLimit}/día · {p.days} d{p.active ? "" : " (oculto)"}</option>)}
                    </select>
                    <button className="btn-ghost !min-h-8 !py-1">Dar plan</button>
                  </form>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
