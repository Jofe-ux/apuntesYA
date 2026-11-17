import "server-only";
import { db } from "./db";
import { getSettings } from "./settings";

type Viewer = { id: string; role: string } | null;
type NoteLike = { id: string; authorId: string; status: string; price: number };

/**
 * ¿Puede este usuario ver/descargar los archivos completos del apunte?
 * - Gratis (o ventas desactivadas) y aprobado: cualquiera.
 * - De pago: autor, staff o quien tenga una compra confirmada.
 * - No aprobado: solo autor y staff.
 */
export async function canAccessFiles(note: NoteLike, viewer: Viewer) {
  const isStaff = viewer?.role === "ADMIN" || viewer?.role === "MODERATOR";
  const isAuthor = viewer?.id === note.authorId;
  if (isStaff || isAuthor) return true;
  if (note.status !== "APPROVED") return false;
  // Con las ventas desactivadas todo es gratis, aunque el apunte tenga precio guardado
  if (note.price === 0 || !(await getSettings()).salesEnabled) return true;
  if (!viewer) return false;
  const purchase = await db.purchase.findUnique({
    where: { buyerId_noteId: { buyerId: viewer.id, noteId: note.id } },
    select: { status: true },
  });
  return purchase?.status === "PAID";
}
