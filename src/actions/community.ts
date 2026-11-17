"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { canAccessFiles } from "@/lib/access";
import { notify } from "@/lib/notify";
import { checkBadges } from "@/lib/badges";
import { DAY_MS, HOUR, TOO_MANY, consume } from "@/lib/rate-limit";
import type { FormState } from "./auth";

const text = (v: FormDataEntryValue | null) => String(v ?? "").trim();

// Selección del catálogo que el usuario hizo: se devuelve en errores para reponerla en el formulario
const catalogValues = (fd: FormData) => ({
  universityId: text(fd.get("universityId")),
  facultyId: text(fd.get("facultyId")),
  careerId: text(fd.get("careerId")),
  subjectId: text(fd.get("subjectId")),
});

// ======================= Reseñas =======================

export async function saveReview(_: FormState, fd: FormData): Promise<FormState> {
  const me = await requireUser();
  if (!consume(`review:${me.id}`, 20, HOUR)) return { error: TOO_MANY };
  const noteId = text(fd.get("noteId"));
  const rating = parseInt(text(fd.get("rating")), 10);
  const body = text(fd.get("body")).slice(0, 1000) || null;
  const values = { rating: String(rating || ""), body: body ?? "" };

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return { error: "Elige de 1 a 5 estrellas", values };
  const note = await db.note.findUnique({ where: { id: noteId } });
  if (!note || note.status !== "APPROVED") return { error: "No se encontró el apunte", values };
  if (note.authorId === me.id) return { error: "No puedes valorar tu propio apunte", values };
  // Para apuntes de pago solo valora quien ya los compró (evita reseñas falsas)
  if (!(await canAccessFiles(note, me))) return { error: "Compra el apunte para poder valorarlo", values };

  const prev = await db.review.findUnique({ where: { noteId_userId: { noteId, userId: me.id } } });
  await db.$transaction([
    prev
      ? db.review.update({ where: { id: prev.id }, data: { rating, body } })
      : db.review.create({ data: { noteId, userId: me.id, rating, body } }),
    db.note.update({
      where: { id: noteId },
      data: prev ? { ratingSum: { increment: rating - prev.rating } } : { ratingSum: { increment: rating }, ratingCount: { increment: 1 } },
    }),
  ]);
  if (!prev) {
    await notify(note.authorId, {
      type: "REVIEW",
      title: `@${me.username} valoró tu apunte con ${rating} ${rating === 1 ? "estrella" : "estrellas"}`,
      body: note.title,
      href: `/apuntes/${noteId}`,
    });
    await checkBadges(note.authorId);
  }
  revalidatePath(`/apuntes/${noteId}`);
  return { ok: prev ? "Reseña actualizada" : "¡Gracias por tu reseña!" };
}

export async function deleteReview(reviewId: string) {
  const me = await requireUser();
  const r = await db.review.findUnique({ where: { id: reviewId } });
  if (!r) return;
  const staff = me.role === "ADMIN" || me.role === "MODERATOR";
  if (r.userId !== me.id && !staff) return;
  await db.$transaction([
    db.review.delete({ where: { id: reviewId } }),
    db.note.update({ where: { id: r.noteId }, data: { ratingSum: { decrement: r.rating }, ratingCount: { decrement: 1 } } }),
  ]);
  revalidatePath(`/apuntes/${r.noteId}`);
}

// ======================= Seguir autores =======================

export async function toggleFollow(authorId: string) {
  const me = await requireUser();
  if (me.id === authorId || !consume(`follow:${me.id}`, 60, HOUR)) return;
  const author = await db.user.findUnique({ where: { id: authorId }, select: { id: true, username: true, active: true } });
  if (!author?.active) return;
  const key = { followerId_authorId: { followerId: me.id, authorId } };
  if (await db.follow.findUnique({ where: key })) {
    await db.follow.delete({ where: key });
  } else {
    await db.follow.create({ data: { followerId: me.id, authorId } });
    await notify(authorId, { type: "FOLLOW", title: `@${me.username} empezó a seguirte`, href: `/usuarios/${me.username}` });
    await checkBadges(authorId);
  }
  revalidatePath(`/usuarios/${author.username}`);
}

// ======================= Colecciones =======================

export async function createCollection(_: FormState, fd: FormData): Promise<FormState> {
  const me = await requireUser();
  const name = text(fd.get("name")).slice(0, 40);
  if (name.length < 2) return { error: "Escribe un nombre (mínimo 2 letras)", values: { name } };
  if ((await db.collection.count({ where: { userId: me.id } })) >= 30) return { error: "Llegaste al máximo de 30 colecciones" };
  if (await db.collection.findUnique({ where: { userId_name: { userId: me.id, name } } }))
    return { error: "Ya tienes una colección con ese nombre", values: { name } };
  await db.collection.create({ data: { userId: me.id, name } });
  revalidatePath("/colecciones");
  return { ok: `Colección “${name}” creada` };
}

export async function deleteCollection(id: string) {
  const me = await requireUser();
  await db.collection.deleteMany({ where: { id, userId: me.id } });
  revalidatePath("/colecciones");
}

/** Guarda el apunte en una colección existente, o en una nueva si se escribe un nombre. */
export async function saveToCollection(_: FormState, fd: FormData): Promise<FormState> {
  const me = await requireUser();
  if (!consume(`collect:${me.id}`, 100, HOUR)) return { error: TOO_MANY };
  const noteId = text(fd.get("noteId"));
  const choice = text(fd.get("collectionId"));
  const newName = text(fd.get("newName")).slice(0, 40);
  const note = await db.note.findUnique({ where: { id: noteId }, select: { id: true, status: true } });
  if (!note || note.status !== "APPROVED") return { error: "No se encontró el apunte" };

  let collection;
  if (choice === "__new__") {
    if (newName.length < 2) return { error: "Escribe el nombre de la nueva colección" };
    collection = await db.collection.findUnique({ where: { userId_name: { userId: me.id, name: newName } } });
    if (!collection) {
      if ((await db.collection.count({ where: { userId: me.id } })) >= 30) return { error: "Llegaste al máximo de 30 colecciones" };
      collection = await db.collection.create({ data: { userId: me.id, name: newName } });
    }
  } else {
    collection = await db.collection.findFirst({ where: { id: choice, userId: me.id } });
    if (!collection) return { error: "Elige una colección" };
  }
  await db.collectionItem.upsert({
    where: { collectionId_noteId: { collectionId: collection.id, noteId } },
    update: {},
    create: { collectionId: collection.id, noteId },
  });
  revalidatePath("/colecciones");
  return { ok: `Guardado en “${collection.name}”` };
}

export async function removeFromCollection(collectionId: string, noteId: string) {
  const me = await requireUser();
  if (!(await db.collection.findFirst({ where: { id: collectionId, userId: me.id } }))) return;
  await db.collectionItem.deleteMany({ where: { collectionId, noteId } });
  revalidatePath("/colecciones");
}

// ======================= Pedidos de apuntes =======================

export async function createRequest(_: FormState, fd: FormData): Promise<FormState> {
  const me = await requireUser();
  const title = text(fd.get("title"));
  const description = text(fd.get("description")).slice(0, 500) || null;
  const universityId = text(fd.get("universityId")) || null;
  const subjectId = text(fd.get("subjectId")) || null;
  const values = { title, description: description ?? "", ...catalogValues(fd) };

  if (title.length < 5 || title.length > 120) return { error: "El título debe tener entre 5 y 120 caracteres", values };
  if (!consume(`request:${me.id}`, 5, DAY_MS)) return { error: TOO_MANY, values };
  if ((await db.noteRequest.count({ where: { userId: me.id, status: "OPEN" } })) >= 10)
    return { error: "Ya tienes 10 pedidos abiertos. Espera a que respondan alguno.", values };

  let uniId = universityId;
  if (subjectId) {
    const s = await db.subject.findFirst({
      where: { id: subjectId, approved: true },
      select: { career: { select: { faculty: { select: { universityId: true } } } } },
    });
    if (!s) return { error: "La materia elegida no es válida", values };
    uniId = s.career.faculty.universityId; // la universidad se deduce de la materia
  } else if (uniId && !(await db.university.findFirst({ where: { id: uniId, approved: true } }))) {
    return { error: "La universidad elegida no es válida", values };
  }
  await db.noteRequest.create({ data: { userId: me.id, title, description, universityId: uniId, subjectId } });
  revalidatePath("/pedidos");
  return { ok: "Pedido publicado. Te avisaremos cuando alguien suba el apunte." };
}

export async function toggleRequestVote(requestId: string) {
  const me = await requireUser();
  if (!consume(`rvote:${me.id}`, 60, HOUR)) return;
  const req = await db.noteRequest.findUnique({ where: { id: requestId } });
  if (!req || req.userId === me.id || req.status !== "OPEN") return;
  const key = { requestId_userId: { requestId, userId: me.id } };
  if (await db.requestVote.findUnique({ where: key })) await db.requestVote.delete({ where: key });
  else await db.requestVote.create({ data: { requestId, userId: me.id } });
  revalidatePath("/pedidos");
}

export async function deleteRequest(id: string) {
  const me = await requireUser();
  const staff = me.role === "ADMIN" || me.role === "MODERATOR";
  await db.noteRequest.deleteMany({ where: staff ? { id } : { id, userId: me.id } });
  revalidatePath("/pedidos");
}

// ======================= Calendario de exámenes =======================

export async function createExam(_: FormState, fd: FormData): Promise<FormState> {
  const me = await requireUser();
  const title = text(fd.get("title"));
  const dateRaw = text(fd.get("date"));
  const subjectId = text(fd.get("subjectId")) || null;
  let universityId = text(fd.get("universityId"));
  const values = { title, date: dateRaw, ...catalogValues(fd) };

  if (title.length < 3 || title.length > 100) return { error: "El título debe tener entre 3 y 100 caracteres", values };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateRaw)) return { error: "Elige una fecha válida", values };
  // Mediodía UTC: evita que la zona horaria mueva el día
  const date = new Date(`${dateRaw}T12:00:00Z`);
  const now = Date.now();
  if (Number.isNaN(date.getTime()) || date.getTime() < now - DAY_MS || date.getTime() > now + 400 * DAY_MS)
    return { error: "La fecha debe ser de hoy en adelante y dentro del próximo año", values };
  if (!consume(`exam:${me.id}`, 10, DAY_MS)) return { error: TOO_MANY, values };

  if (subjectId) {
    const s = await db.subject.findFirst({
      where: { id: subjectId, approved: true },
      select: { career: { select: { faculty: { select: { universityId: true } } } } },
    });
    if (!s) return { error: "La materia elegida no es válida", values };
    universityId = s.career.faculty.universityId;
  }
  if (!(await db.university.findFirst({ where: { id: universityId, approved: true } })))
    return { error: "Elige una universidad", values };

  // Staff y autores con al menos un apunte publicado son de confianza: se publica al instante.
  // El resto queda en revisión para evitar fechas falsas o spam.
  const staff = me.role === "ADMIN" || me.role === "MODERATOR";
  const trusted = staff || (await db.note.count({ where: { authorId: me.id, status: "APPROVED" } })) > 0;
  await db.examEvent.create({
    data: { title, date, universityId, subjectId, createdById: me.id, status: trusted ? "APPROVED" : "PENDING" },
  });
  revalidatePath("/calendario");
  revalidatePath("/admin/examenes");
  return {
    ok: trusted
      ? "Examen agregado al calendario"
      : "Enviado. Un moderador lo revisará antes de publicarlo; mientras tanto solo tú lo ves.",
  };
}

export async function deleteExam(id: string) {
  const me = await requireUser();
  const staff = me.role === "ADMIN" || me.role === "MODERATOR";
  await db.examEvent.deleteMany({ where: staff ? { id } : { id, createdById: me.id } });
  revalidatePath("/calendario");
}

// ======================= Notificaciones =======================

export async function markAllRead() {
  const me = await requireUser();
  await db.notification.updateMany({ where: { userId: me.id, read: false }, data: { read: true } });
  revalidatePath("/", "layout");
}

/** Marca como leída y lleva al destino de la notificación. */
export async function openNotification(id: string) {
  const me = await requireUser();
  const n = await db.notification.findFirst({ where: { id, userId: me.id } });
  if (!n) redirect("/notificaciones");
  if (!n.read) await db.notification.update({ where: { id }, data: { read: true } });
  redirect(n.href ?? "/notificaciones");
}
