import "server-only";
import { db } from "./db";
import { notifyMany } from "./notify";
import { DAY_MS, consume } from "./rate-limit";

export const NEW = "__new";

/**
 * Universidades y carreras para los selectores de perfil/bienvenida: las aprobadas, más las que el propio
 * usuario sugirió y aún no revisa un administrador (para que no desaparezcan de su perfil).
 */
export async function pickerData(userId?: string) {
  const me = userId ? await db.user.findUnique({ where: { id: userId }, select: { universityId: true, careerId: true } }) : null;
  const [universities, careers] = await Promise.all([
    db.university.findMany({
      where: { OR: [{ approved: true }, ...(me?.universityId ? [{ id: me.universityId }] : [])] },
      orderBy: { name: "asc" },
      select: { id: true, name: true, approved: true },
    }),
    db.career.findMany({
      where: {
        OR: [
          { approved: true, faculty: { approved: true, university: { approved: true } } },
          ...(me?.careerId ? [{ id: me.careerId }] : []),
        ],
      },
      orderBy: { name: "asc" },
      select: { id: true, name: true, approved: true, faculty: { select: { universityId: true } } },
    }),
  ]);
  return {
    universities: universities.map((u) => ({ id: u.id, name: u.approved ? u.name : `${u.name} (pendiente de revisión)` })),
    careers: careers.map((c) => ({ id: c.id, name: c.approved ? c.name : `${c.name} (pendiente de revisión)`, universityId: c.faculty.universityId })),
  };
}

const clean = (v: FormDataEntryValue | null) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, 100);

export type CatalogChoice = { error: string } | { universityId: string | null; careerId: string | null };

/**
 * Interpreta lo que eligió el usuario: universidad y carrera existentes, o nuevas escritas por él.
 * Lo nuevo se crea como "sugerido" (approved=false) y un administrador lo revisa en Admin → Catálogo.
 */
export async function resolveCatalogChoice(fd: FormData, userId: string): Promise<CatalogChoice> {
  const uniSel = clean(fd.get("universityId"));
  const careerSel = clean(fd.get("careerId"));
  const creating = uniSel === NEW || careerSel === NEW;
  const created: string[] = [];

  if (creating && !consume(`catalog:${userId}`, 6, DAY_MS)) return { error: "Hoy ya sugeriste varias universidades o carreras. Inténtalo mañana o escríbenos en Sugerencias." };

  // ---- Universidad ----
  let universityId: string | null = null;
  if (uniSel === NEW) {
    const name = clean(fd.get("newUniversity"));
    if (name.length < 3) return { error: "Escribe el nombre de tu universidad (mínimo 3 letras)." };
    const found = await db.university.findFirst({ where: { name: { equals: name, mode: "insensitive" } }, select: { id: true } });
    if (found) universityId = found.id;
    else {
      universityId = (await db.university.create({ data: { name, approved: false }, select: { id: true } })).id;
      created.push(`universidad “${name}”`);
    }
  } else if (uniSel) {
    const u = await db.university.findFirst({ where: { id: uniSel, OR: [{ approved: true }, { users: { some: { id: userId } } }] }, select: { id: true } });
    universityId = u?.id ?? null;
  }

  // ---- Carrera ----
  let careerId: string | null = null;
  const newCareerName = clean(fd.get("newCareer"));
  if (universityId && (careerSel === NEW || (uniSel === NEW && newCareerName))) {
    if (newCareerName.length < 3) return { error: "Escribe el nombre de tu carrera (mínimo 3 letras)." };
    const facultyName = clean(fd.get("newFaculty")) || "General";
    let faculty = await db.faculty.findFirst({ where: { universityId, name: { equals: facultyName, mode: "insensitive" } }, select: { id: true } });
    if (!faculty) {
      faculty = await db.faculty.create({ data: { name: facultyName, universityId, approved: false }, select: { id: true } });
      created.push(`facultad “${facultyName}”`);
    }
    const career =
      (await db.career.findFirst({ where: { facultyId: faculty.id, name: { equals: newCareerName, mode: "insensitive" } }, select: { id: true } })) ??
      (await db.career.create({ data: { name: newCareerName, facultyId: faculty.id, approved: false }, select: { id: true } }));
    careerId = career.id;
    created.push(`carrera “${newCareerName}”`);
  } else if (universityId && careerSel && careerSel !== NEW) {
    const c = await db.career.findFirst({
      where: { id: careerSel, faculty: { universityId }, OR: [{ approved: true }, { users: { some: { id: userId } } }] },
      select: { id: true },
    });
    careerId = c?.id ?? null;
  }

  // Aviso a los administradores solo si se creó algo nuevo
  if (created.length > 0) {
    const admins = await db.user.findMany({ where: { role: "ADMIN", active: true, id: { not: userId } }, select: { id: true } });
    await notifyMany(admins.map((a) => a.id), {
      type: "CATALOG",
      title: "Nueva sugerencia de catálogo",
      body: `Un estudiante sugirió: ${created.join(", ")}`,
      href: "/admin/catalogo",
    });
  }
  return { universityId, careerId };
}
