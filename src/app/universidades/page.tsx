import Link from "next/link";
import { Landmark } from "lucide-react";
import { db } from "@/lib/db";
import { EmptyState, PageHeader } from "@/components/ui";

export const metadata = { title: "Universidades" };

const APPROVED = { status: "APPROVED" } as const;

export default async function Universities() {
  const unis = await db.university.findMany({
    where: { approved: true },
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      shortName: true,
      city: true,
      _count: { select: { notes: { where: APPROVED } } },
      faculties: {
        where: { approved: true },
        orderBy: { name: "asc" },
        select: { id: true, name: true, _count: { select: { notes: { where: APPROVED } } } },
      },
    },
  });

  return (
    <div>
      <PageHeader title="Universidades" description="Entra a tu universidad y llega directo a los apuntes de tu facultad." />
      {unis.length === 0 ? (
        <EmptyState icon={Landmark} title="Todavía no hay universidades">
          El administrador las irá agregando. Si falta la tuya, puedes sugerirla al subir un apunte.
        </EmptyState>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {unis.map((u) => (
            <section key={u.id} className="card p-5">
              <div className="flex items-start gap-3">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand-ink">
                  <Landmark className="size-5" aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <h2 className="font-semibold leading-snug text-balance">
                    <Link href={`/explorar?universityId=${u.id}`} className="hover:text-brand-ink">{u.name}</Link>
                  </h2>
                  <p className="text-sm text-ink-2">
                    {[u.shortName, u.city].filter(Boolean).join(" · ")}
                    {u.shortName || u.city ? " · " : ""}
                    {u._count.notes} apuntes
                  </p>
                </div>
              </div>
              {u.faculties.length > 0 && (
                <ul className="mt-4 flex flex-wrap gap-2">
                  {u.faculties.map((f) => (
                    <li key={f.id}>
                      <Link
                        href={`/explorar?universityId=${u.id}&facultyId=${f.id}`}
                        className="chip py-1.5 hover:bg-hover hover:text-ink"
                      >
                        {f.name}
                        <span className="text-ink-3">{f._count.notes}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
