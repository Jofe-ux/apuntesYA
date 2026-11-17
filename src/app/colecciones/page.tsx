import Link from "next/link";
import { FolderOpen, Trash2, X } from "lucide-react";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { deleteCollection, removeFromCollection } from "@/actions/community";
import { CreateCollectionForm } from "@/components/community-forms";
import { EmptyState, PageHeader } from "@/components/ui";

export const metadata = { title: "Mis colecciones" };

export default async function Collections() {
  const me = await requireUser();
  const collections = await db.collection.findMany({
    where: { userId: me.id },
    orderBy: { createdAt: "desc" },
    include: {
      items: {
        orderBy: { addedAt: "desc" },
        include: { note: { select: { id: true, title: true, status: true, subject: { select: { name: true } } } } },
      },
    },
  });

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title="Mis colecciones" description="Agrupa apuntes por materia, parcial o tema para estudiar ordenado." />
      <div className="card p-4"><CreateCollectionForm /></div>

      {collections.length === 0 ? (
        <EmptyState icon={FolderOpen} title="Aún no tienes colecciones">
          Crea una arriba, o desde cualquier apunte con “Guardar en una colección”.
        </EmptyState>
      ) : (
        collections.map((c) => {
          const visible = c.items.filter((i) => i.note.status === "APPROVED");
          return (
            <section key={c.id} className="card p-4">
              <div className="mb-2 flex items-center gap-2">
                <FolderOpen className="size-5 text-brand-ink" aria-hidden />
                <h2 className="min-w-0 flex-1 truncate font-semibold">{c.name}</h2>
                <span className="text-xs text-ink-2">{visible.length} apuntes</span>
                <form action={deleteCollection.bind(null, c.id)}>
                  <button className="btn-danger" aria-label={`Eliminar colección ${c.name}`}>
                    <Trash2 className="size-3.5" aria-hidden /> Eliminar
                  </button>
                </form>
              </div>
              {visible.length === 0 ? (
                <p className="text-sm text-ink-2">Vacía. Agrega apuntes desde su página.</p>
              ) : (
                <ul className="divide-y divide-line">
                  {visible.map(({ note }) => (
                    <li key={note.id} className="flex items-center gap-2 py-2 text-sm">
                      <Link href={`/apuntes/${note.id}`} className="min-w-0 flex-1 truncate font-medium hover:text-brand-ink">
                        {note.title}
                      </Link>
                      <span className="hidden shrink-0 text-xs text-ink-2 sm:inline">{note.subject.name}</span>
                      <form action={removeFromCollection.bind(null, c.id, note.id)}>
                        <button className="rounded p-1 text-ink-3 hover:bg-hover hover:text-ink" aria-label={`Quitar ${note.title} de la colección`}>
                          <X className="size-4" aria-hidden />
                        </button>
                      </form>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })
      )}
    </div>
  );
}
