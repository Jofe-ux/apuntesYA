import "server-only";
import { db } from "./db";

/** Universidades y carreras aprobadas para los selectores de perfil/bienvenida. */
export async function pickerData() {
  const [universities, careers] = await Promise.all([
    db.university.findMany({ where: { approved: true }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
    db.career.findMany({
      where: { approved: true, faculty: { approved: true, university: { approved: true } } },
      orderBy: { name: "asc" },
      select: { id: true, name: true, faculty: { select: { universityId: true } } },
    }),
  ]);
  return { universities, careers: careers.map((c) => ({ id: c.id, name: c.name, universityId: c.faculty.universityId })) };
}

/** La carrera debe pertenecer a la universidad elegida; si no, se descarta. */
export async function validCareer(careerId: string | null, universityId: string | null) {
  if (!careerId || !universityId) return null;
  const c = await db.career.findFirst({ where: { id: careerId, approved: true, faculty: { universityId } }, select: { id: true } });
  return c?.id ?? null;
}
