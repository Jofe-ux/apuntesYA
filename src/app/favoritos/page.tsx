import Link from "next/link";
import { Heart } from "lucide-react";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { cardSelect } from "@/lib/queries";
import { EmptyState, NoteCard, PageHeader } from "@/components/ui";

export const metadata = { title: "Favoritos" };

export default async function Favorites() {
  const me = await requireUser();
  const notes = await db.note.findMany({
    where: { status: "APPROVED", favorites: { some: { userId: me.id } } },
    orderBy: { createdAt: "desc" },
    select: cardSelect,
  });
  return (
    <div>
      <PageHeader title="Favoritos" description="Los apuntes que guardaste para estudiar después." />
      {notes.length === 0 ? (
        <EmptyState icon={Heart} title="Todavía no guardaste apuntes">
          Toca “Guardar” en cualquier apunte para encontrarlo aquí.
          <div className="mt-4">
            <Link href="/explorar" className="btn">Explorar apuntes</Link>
          </div>
        </EmptyState>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 2xl:grid-cols-4">
          {notes.map((n) => <NoteCard key={n.id} note={n} />)}
        </div>
      )}
    </div>
  );
}
