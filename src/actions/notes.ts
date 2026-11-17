"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { saveFile, deleteStored } from "@/lib/storage";
import { makeThumbnail } from "@/lib/thumbnail";
import { MAX_PRICE_CENTS, parseBs } from "@/lib/money";
import { getSettings } from "@/lib/settings";
import { fileMatchesExt } from "@/lib/file-sniff";
import { scanBuffer } from "@/lib/antivirus";
import { HOUR, TOO_MANY, consume } from "@/lib/rate-limit";
import { ALLOWED, MAX_FILES, MAX_FILE_MB, MAX_TOTAL_MB, extOf } from "@/lib/formats";
import type { FormState } from "./auth";

const text = (v: FormDataEntryValue | null) => String(v ?? "").trim();
const NEW = "__new__";

export async function createNote(fd: FormData): Promise<FormState> {
  const user = await requireUser();
  if (!consume(`upload:${user.id}`, 10, HOUR)) return { error: TOO_MANY };

  const title = text(fd.get("title"));
  const description = text(fd.get("description"));
  if (title.length < 5 || title.length > 120) return { error: "El título debe tener entre 5 y 120 caracteres" };
  if (description.length < 10 || description.length > 2000)
    return { error: "La descripción debe tener entre 10 y 2000 caracteres" };
  const priceRaw = text(fd.get("price"));
  const { salesEnabled } = await getSettings();
  // Con las ventas desactivadas el precio se ignora: todo se publica gratis
  const price = !salesEnabled || priceRaw === "" ? 0 : parseBs(priceRaw);
  if (price === null || price > MAX_PRICE_CENTS)
    return { error: `Precio inválido (usa 0 para gratis; máximo Bs ${MAX_PRICE_CENTS / 100})` };
  if (price > 0 && price < 100) return { error: "El precio mínimo es Bs 1.00 (o 0 si es gratis)" };
  if (fd.get("rights") !== "on")
    return { error: "Debes confirmar que el contenido es tuyo o que puedes compartirlo" };

  // Los archivos llegan en el orden elegido: el primero es el principal
  const files = fd.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
  if (files.length === 0) return { error: "Sube al menos un archivo" };
  if (files.length > MAX_FILES) return { error: `Máximo ${MAX_FILES} archivos por apunte` };
  if (files.reduce((a, f) => a + f.size, 0) > MAX_TOTAL_MB * 1024 * 1024)
    return { error: `El total no puede pasar de ${MAX_TOTAL_MB} MB` };
  for (const f of files) {
    if (!(extOf(f.name) in ALLOWED)) return { error: `Formato no permitido: ${f.name}` };
    if (f.size > MAX_FILE_MB * 1024 * 1024) return { error: `${f.name} supera los ${MAX_FILE_MB} MB` };
    // La extensión la elige quien sube el archivo: verificamos que el contenido sea de ese formato
    if (!(await fileMatchesExt(f, extOf(f.name)))) return { error: `${f.name}: el contenido no corresponde a su formato` };
    const virus = await scanBuffer(Buffer.from(await f.arrayBuffer())); // no hace nada si ClamAV no está configurado
    if (virus) return { error: `${f.name}: ${virus}` };
  }

  // Resolver universidad > facultad > carrera > materia (existente o sugerida)
  let universityId = text(fd.get("universityId"));
  let facultyId = text(fd.get("facultyId"));
  let careerId = text(fd.get("careerId"));
  let subjectId = text(fd.get("subjectId"));
  const nameOf = (k: string) => text(fd.get(k)).slice(0, 100);

  if (universityId === NEW) {
    const name = nameOf("newUniversity");
    if (name.length < 2) return { error: "Escribe el nombre de la universidad" };
    const u = await db.university.upsert({ where: { name }, update: {}, create: { name, approved: false } });
    universityId = u.id;
    facultyId = careerId = subjectId = NEW;
  }
  if (facultyId === NEW) {
    const name = nameOf("newFaculty");
    if (name.length < 2) return { error: "Escribe el nombre de la facultad" };
    const f = await db.faculty.upsert({
      where: { universityId_name: { universityId, name } },
      update: {},
      create: { name, universityId, approved: false },
    });
    facultyId = f.id;
    careerId = subjectId = NEW;
  }
  if (careerId === NEW) {
    const name = nameOf("newCareer");
    if (name.length < 2) return { error: "Escribe el nombre de la carrera" };
    const c = await db.career.upsert({
      where: { facultyId_name: { facultyId, name } },
      update: {},
      create: { name, facultyId, approved: false },
    });
    careerId = c.id;
    subjectId = NEW;
  }
  if (subjectId === NEW) {
    const name = nameOf("newSubject");
    if (name.length < 2) return { error: "Escribe el nombre de la materia" };
    const s = await db.subject.upsert({
      where: { careerId_name: { careerId, name } },
      update: {},
      create: { name, careerId, approved: false },
    });
    subjectId = s.id;
  }

  // Validar que la cadena sea coherente (evita ids manipulados)
  const subject = await db.subject.findUnique({
    where: { id: subjectId },
    include: { career: { include: { faculty: true } } },
  });
  if (
    !subject ||
    subject.careerId !== careerId ||
    subject.career.facultyId !== facultyId ||
    subject.career.faculty.universityId !== universityId
  )
    return { error: "La selección de universidad, facultad, carrera y materia no es válida" };

  // Si responde un pedido abierto, queda vinculado (se marca resuelto al aprobarse)
  const reqId = text(fd.get("requestId"));
  const request = reqId ? await db.noteRequest.findFirst({ where: { id: reqId, status: "OPEN" }, select: { id: true } }) : null;

  const stored: string[] = [];
  let noteId: string;
  try {
    const rows = [];
    for (const [i, f] of files.entries()) {
      const storedName = await saveFile(f);
      stored.push(storedName);
      rows.push({
        position: i,
        originalName: f.name.slice(0, 200),
        storedName,
        mimeType: ALLOWED[extOf(f.name)],
        size: f.size,
      });
    }
    // Miniatura de la primera página del archivo principal (si falla, queda el icono)
    const thumbnail = await makeThumbnail(
      Buffer.from(await files[0].arrayBuffer()),
      rows[0].mimeType,
      files[0].name,
    );
    if (thumbnail) stored.push(thumbnail);
    const note = await db.note.create({
      data: {
        thumbnail,
        price,
        requestId: request?.id ?? null,
        title,
        description,
        authorId: user.id,
        universityId,
        facultyId,
        careerId,
        subjectId,
        status: "PENDING",
        files: { create: rows },
      },
    });
    noteId = note.id;
  } catch (e) {
    console.error("[createNote] error al guardar el apunte:", e);
    await Promise.all(stored.map(deleteStored));
    return { error: "No se pudo guardar el apunte. Inténtalo de nuevo." };
  }
  revalidatePath("/admin");
  redirect(`/mis-apuntes?subido=${noteId}`);
}

export async function toggleFavorite(noteId: string) {
  const user = await requireUser();
  if (!consume(`fav:${user.id}`, 60, HOUR)) return;
  if (!(await db.note.findUnique({ where: { id: noteId }, select: { id: true } }))) return;
  const key = { userId_noteId: { userId: user.id, noteId } };
  const existing = await db.favorite.findUnique({ where: key });
  if (existing) await db.favorite.delete({ where: key });
  else await db.favorite.create({ data: { userId: user.id, noteId } });
  revalidatePath(`/apuntes/${noteId}`);
}

const reportSchema = z.object({
  noteId: z.string(),
  reason: z.string().trim().min(5, "Cuéntanos el motivo").max(500),
});

export async function reportNote(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const p = reportSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: p.error.issues[0].message };
  if (!consume(`report:${user.id}`, 10, HOUR)) return { error: TOO_MANY };
  const target = await db.note.findUnique({ where: { id: p.data.noteId }, select: { id: true, status: true } });
  if (!target || target.status !== "APPROVED") return { error: "No se encontró el apunte" };
  // Un usuario no puede llenar la cola de moderación con el mismo reporte
  const dup = await db.report.findFirst({ where: { noteId: target.id, userId: user.id, resolved: false } });
  if (dup) return { ok: "Ya recibimos tu reporte; lo estamos revisando." };
  await db.report.create({ data: { noteId: p.data.noteId, userId: user.id, reason: p.data.reason } });
  return { ok: "Gracias, revisaremos el apunte." };
}

export async function deleteOwnNote(noteId: string) {
  const user = await requireUser();
  const note = await db.note.findUnique({ where: { id: noteId }, include: { files: true } });
  if (!note || note.authorId !== user.id) return;
  await db.note.delete({ where: { id: noteId } });
  await Promise.all(
    [...note.files.map((f) => f.storedName), ...(note.thumbnail ? [note.thumbnail] : [])].map(deleteStored),
  );
  revalidatePath("/mis-apuntes");
}
