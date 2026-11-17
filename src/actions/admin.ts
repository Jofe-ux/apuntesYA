"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireAdmin, requireStaff } from "@/lib/auth";
import { deleteStored } from "@/lib/storage";
import { notify, notifyMany } from "@/lib/notify";
import { checkBadges } from "@/lib/badges";
import { getSettings, setSetting } from "@/lib/settings";
import { DEFAULT_PRIVACY, DEFAULT_TERMS } from "@/lib/legal-defaults";

const s = (v: FormDataEntryValue | null) => String(v ?? "").trim();

// ---- Moderación (admin y moderador) ----
export async function approveNote(id: string) {
  await requireStaff();
  const before = await db.note.findUnique({ where: { id }, select: { status: true } });
  const note = await db.note.update({ where: { id }, data: { status: "APPROVED", rejectReason: null } });
  // Al aprobar un apunte quedan aprobadas las entradas de catálogo que sugirió
  await db.$transaction([
    db.university.update({ where: { id: note.universityId }, data: { approved: true } }),
    db.faculty.update({ where: { id: note.facultyId }, data: { approved: true } }),
    db.career.update({ where: { id: note.careerId }, data: { approved: true } }),
    db.subject.update({ where: { id: note.subjectId }, data: { approved: true } }),
  ]);

  // Eventos de comunidad: solo la primera vez que se aprueba
  if (before && before.status !== "APPROVED") {
    await notify(note.authorId, { type: "NOTE_APPROVED", title: "Tu apunte fue publicado", body: note.title, href: `/apuntes/${note.id}` });
    const followers = await db.follow.findMany({ where: { authorId: note.authorId }, select: { followerId: true } });
    const author = await db.user.findUnique({ where: { id: note.authorId }, select: { username: true } });
    await notifyMany(followers.map((f) => f.followerId), { type: "NEW_NOTE", title: `@${author?.username} publicó un apunte`, body: note.title, href: `/apuntes/${note.id}` });
    if (note.requestId) {
      const req = await db.noteRequest.findUnique({ where: { id: note.requestId } });
      if (req && req.status === "OPEN") {
        await db.noteRequest.update({ where: { id: req.id }, data: { status: "FULFILLED", fulfilledNoteId: note.id } });
        await notify(req.userId, { type: "REQUEST_DONE", title: "Alguien subió el apunte que pediste", body: note.title, href: `/apuntes/${note.id}` });
      }
    }
    await checkBadges(note.authorId);
  }
  revalidatePath("/", "layout");
}

export async function rejectNote(id: string, fd: FormData) {
  await requireStaff();
  const reason = s(fd.get("reason")) || "No cumple las normas";
  const note = await db.note.update({ where: { id }, data: { status: "REJECTED", rejectReason: reason } });
  await notify(note.authorId, { type: "NOTE_REJECTED", title: "Tu apunte no fue aprobado", body: `${note.title} — ${reason}`, href: "/mis-apuntes" });
  revalidatePath("/", "layout");
}

export async function toggleFeatured(id: string) {
  await requireStaff();
  const n = await db.note.findUnique({ where: { id } });
  if (n) await db.note.update({ where: { id }, data: { featured: !n.featured } });
  revalidatePath("/", "layout");
}

export async function adminDeleteNote(id: string) {
  await requireStaff();
  const n = await db.note.findUnique({ where: { id }, include: { files: true } });
  if (!n) return;
  await db.note.delete({ where: { id } });
  await Promise.all([...n.files.map((f) => f.storedName), ...(n.thumbnail ? [n.thumbnail] : [])].map(deleteStored));
  revalidatePath("/", "layout");
}

export async function resolveReport(id: string) {
  await requireStaff();
  await db.report.update({ where: { id }, data: { resolved: true } });
  revalidatePath("/admin/reportes");
}

// ---- Calendario de exámenes (admin y moderador) ----
export async function approveExam(id: string) {
  await requireStaff();
  const done = await db.examEvent.updateMany({ where: { id, status: "PENDING" }, data: { status: "APPROVED" } });
  if (done.count > 0) {
    const e = await db.examEvent.findUnique({ where: { id } });
    if (e) await notify(e.createdById, { type: "EXAM", title: "Tu examen fue publicado en el calendario", body: e.title, href: "/calendario" });
  }
  revalidatePath("/admin/examenes");
  revalidatePath("/calendario");
}

export async function rejectExam(id: string) {
  await requireStaff();
  const e = await db.examEvent.findUnique({ where: { id } });
  if (!e) return;
  await db.examEvent.delete({ where: { id } });
  await notify(e.createdById, { type: "EXAM", title: "Tu examen no fue publicado", body: `${e.title} — no pudimos verificar la fecha`, href: "/calendario" });
  revalidatePath("/admin/examenes");
}

// ---- Catálogo (solo admin) ----
export async function addUniversity(fd: FormData) {
  await requireAdmin();
  const name = s(fd.get("name"));
  if (name.length < 2) return;
  await db.university.upsert({
    where: { name },
    update: { approved: true },
    create: { name, shortName: s(fd.get("shortName")) || null, city: s(fd.get("city")) || null },
  });
  revalidatePath("/", "layout");
}

export async function addFaculty(fd: FormData) {
  await requireAdmin();
  const name = s(fd.get("name"));
  const universityId = s(fd.get("universityId"));
  if (name.length < 2 || !universityId) return;
  await db.faculty.upsert({
    where: { universityId_name: { universityId, name } },
    update: { approved: true },
    create: { name, universityId },
  });
  revalidatePath("/", "layout");
}

export async function addCareer(fd: FormData) {
  await requireAdmin();
  const name = s(fd.get("name"));
  const facultyId = s(fd.get("facultyId"));
  if (name.length < 2 || !facultyId) return;
  await db.career.upsert({
    where: { facultyId_name: { facultyId, name } },
    update: { approved: true },
    create: { name, facultyId },
  });
  revalidatePath("/", "layout");
}

export async function addSubject(fd: FormData) {
  await requireAdmin();
  const name = s(fd.get("name"));
  const careerId = s(fd.get("careerId"));
  const semester = parseInt(s(fd.get("semester")), 10);
  if (name.length < 2 || !careerId) return;
  await db.subject.upsert({
    where: { careerId_name: { careerId, name } },
    update: { approved: true },
    create: { name, careerId, semester: Number.isFinite(semester) ? semester : null },
  });
  revalidatePath("/", "layout");
}

type Level = "university" | "faculty" | "career" | "subject";

export async function deleteCatalogItem(level: Level, id: string) {
  await requireAdmin();
  // Si ya tiene apuntes asociados no se puede borrar
  const where =
    level === "university" ? { universityId: id }
    : level === "faculty" ? { facultyId: id }
    : level === "career" ? { careerId: id }
    : { subjectId: id };
  if ((await db.note.count({ where })) > 0) return;
  if (level === "university") await db.university.delete({ where: { id } });
  if (level === "faculty") await db.faculty.delete({ where: { id } });
  if (level === "career") await db.career.delete({ where: { id } });
  if (level === "subject") await db.subject.delete({ where: { id } });
  revalidatePath("/", "layout");
}

// ---- Usuarios (solo admin) ----
export async function toggleUserActive(id: string) {
  const me = await requireAdmin();
  if (me.id === id) return;
  const u = await db.user.findUnique({ where: { id } });
  if (u) await db.user.update({ where: { id }, data: { active: !u.active } });
  revalidatePath("/admin/usuarios");
}

export async function setUserRole(id: string, fd: FormData) {
  const me = await requireAdmin();
  const role = s(fd.get("role"));
  if (me.id === id || !["STUDENT", "MODERATOR", "ADMIN"].includes(role)) return;
  await db.user.update({ where: { id }, data: { role } });
  revalidatePath("/admin/usuarios");
}

// ---- IA (solo admin) ----
/** Regala (o quita con un número negativo) créditos de IA a un usuario. */
export async function grantAiCredits(id: string, fd: FormData) {
  await requireAdmin();
  const n = parseInt(s(fd.get("credits")), 10);
  if (!Number.isInteger(n) || n === 0 || Math.abs(n) > 10_000) return;
  const u = await db.user.findUnique({ where: { id }, select: { aiCredits: true } });
  if (!u) return;
  await db.user.update({ where: { id }, data: { aiCredits: Math.max(0, u.aiCredits + n) } });
  if (n > 0) await notify(id, { type: "BADGE", title: `Recibiste ${n} créditos de IA`, href: "/explorar" });
  revalidatePath("/admin/usuarios");
}

// ---- Textos legales (solo admin) ----
export async function saveLegal(fd: FormData) {
  await requireAdmin();
  const cur = await getSettings();
  const clean = (v: FormDataEntryValue | null) => String(v ?? "").replace(/\r\n/g, "\n").trim().slice(0, 40_000);
  const name = clean(fd.get("legalName")).slice(0, 80) || "ApuntesYA";
  const email = clean(fd.get("contactEmail")).slice(0, 120);
  // Si el texto es igual a la plantilla (o se pidió restaurar) se guarda vacío: así sigue la plantilla del sistema
  const pick = (field: string, reset: string, def: string) => {
    const v = clean(fd.get(field));
    return fd.get(reset) === "on" || v === def.trim() ? "" : v;
  };
  const terms = pick("termsContent", "resetTerms", DEFAULT_TERMS);
  const privacy = pick("privacyContent", "resetPrivacy", DEFAULT_PRIVACY);

  const changed = terms !== cur.termsContent.trim() || privacy !== cur.privacyContent.trim() || name !== cur.legalName || email !== cur.contactEmail;
  await setSetting("legalName", name);
  await setSetting("contactEmail", email);
  await setSetting("termsContent", terms);
  await setSetting("privacyContent", privacy);
  // La fecha/versión solo cambia cuando algo cambió de verdad: así los usuarios vuelven a aceptar solo si hace falta
  if (changed) await setSetting("legalUpdatedAt", new Date().toISOString());
  revalidatePath("/", "layout");
}
