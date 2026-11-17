"use server";

import { isProvider } from "@/lib/ai";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireAdmin, requireUser } from "@/lib/auth";
import { getSettings, setSetting } from "@/lib/settings";
import { saveFile } from "@/lib/storage";
import { fileMatchesExt, IMAGE_EXT } from "@/lib/file-sniff";
import { notify } from "@/lib/notify";
import { parseBs, MAX_PRICE_CENTS } from "@/lib/money";
import { HOUR, TOO_MANY, consume } from "@/lib/rate-limit";
import type { FormState } from "./auth";

const text = (v: FormDataEntryValue | null) => String(v ?? "").trim();
const RECEIPT_TYPES = ["image/png", "image/jpeg", "image/webp", "application/pdf"];
const DAY = 86_400_000;

// ============================ Estudiante ============================

/** Compra de un paquete de créditos o de un plan: se paga por QR y el admin confirma el comprobante. */
export async function buyAiItem(_: FormState, fd: FormData): Promise<FormState> {
  const me = await requireUser();
  if (!(await getSettings()).aiSalesEnabled) return { error: "La compra de créditos y planes no está activa por ahora" };
  if (!consume(`aibuy:${me.id}`, 10, HOUR)) return { error: TOO_MANY };

  const kind = text(fd.get("kind"));
  const id = text(fd.get("itemId"));
  const reference = text(fd.get("reference")).slice(0, 80) || null;
  const file = fd.get("receipt");
  if (!(file instanceof File) || file.size === 0) return { error: "Sube la captura de tu comprobante de pago" };
  if (!RECEIPT_TYPES.includes(file.type)) return { error: "El comprobante debe ser imagen (PNG/JPG/WebP) o PDF" };
  if (file.size > 5 * 1024 * 1024) return { error: "El comprobante no debe pasar de 5 MB" };
  if (!(await fileMatchesExt(file, IMAGE_EXT[file.type]))) return { error: "El comprobante no es un archivo válido" };

  // Se copian nombre, créditos y precio al pedido: si el admin edita el paquete después, este pedido no cambia
  let snap: { itemName: string; credits: number; planDaily: number; planDays: number; amount: number } | null = null;
  if (kind === "CREDITS") {
    const p = await db.aiPack.findFirst({ where: { id, active: true } });
    if (p) snap = { itemName: p.name, credits: p.credits, planDaily: 0, planDays: 0, amount: p.price };
  } else if (kind === "PLAN") {
    const p = await db.aiPlan.findFirst({ where: { id, active: true } });
    if (p) snap = { itemName: p.name, credits: 0, planDaily: p.dailyLimit, planDays: p.days, amount: p.price };
  }
  if (!snap) return { error: "Ese paquete ya no está disponible" };
  if ((await db.aiOrder.count({ where: { userId: me.id, status: "PENDING" } })) >= 3)
    return { error: "Ya tienes 3 pagos en revisión. Espera a que se confirmen." };

  const receipt = await saveFile(file, "receipts");
  await db.aiOrder.create({ data: { userId: me.id, kind, receipt, reference, ...snap } });
  revalidatePath("/creditos");
  revalidatePath("/admin/pagos");
  return { ok: "¡Comprobante enviado! Lo revisaremos y te avisaremos cuando se confirme el pago." };
}

// ============================ Admin: pagos ============================

/** Activa o extiende un plan: si ya tiene uno activo, los días se suman a continuación y el cupo diario es el mayor de los dos. */
async function extendPlan(userId: string, daily: number, days: number) {
  const u = await db.user.findUniqueOrThrow({ where: { id: userId }, select: { aiPlanDaily: true, aiPlanUntil: true } });
  const now = Date.now();
  const active = !!u.aiPlanUntil && u.aiPlanUntil.getTime() > now;
  const base = active ? u.aiPlanUntil!.getTime() : now;
  await db.user.update({
    where: { id: userId },
    data: { aiPlanUntil: new Date(base + days * DAY), aiPlanDaily: Math.max(active ? u.aiPlanDaily : 0, daily) },
  });
}

export async function confirmAiOrder(id: string) {
  await requireAdmin();
  // updateMany con PENDING evita confirmar dos veces el mismo pedido
  const done = await db.aiOrder.updateMany({ where: { id, status: "PENDING" }, data: { status: "PAID", resolvedAt: new Date() } });
  if (done.count === 0) return;
  const o = await db.aiOrder.findUniqueOrThrow({ where: { id } });

  if (o.kind === "CREDITS") {
    await db.user.update({ where: { id: o.userId }, data: { aiCredits: { increment: o.credits } } });
    await notify(o.userId, { type: "PAYMENT", title: `Pago confirmado: +${o.credits} créditos de IA`, body: o.itemName, href: "/creditos" });
  } else {
    await extendPlan(o.userId, o.planDaily, o.planDays);
    await notify(o.userId, { type: "PAYMENT", title: `Plan activado: ${o.planDaily} consultas por día`, body: `${o.itemName} · ${o.planDays} días`, href: "/creditos" });
  }
  revalidatePath("/admin/pagos");
  revalidatePath("/admin/ganancias");
  revalidatePath("/creditos");
}

export async function rejectAiOrder(id: string, fd: FormData) {
  await requireAdmin();
  const reason = text(fd.get("reason")) || "No pudimos verificar el pago";
  const done = await db.aiOrder.updateMany({ where: { id, status: "PENDING" }, data: { status: "REJECTED", resolvedAt: new Date(), rejectReason: reason } });
  if (done.count > 0) {
    const o = await db.aiOrder.findUnique({ where: { id } });
    if (o) await notify(o.userId, { type: "PAYMENT", title: "Pago de IA rechazado", body: `${o.itemName} — ${reason}`, href: "/creditos" });
  }
  revalidatePath("/admin/pagos");
}

// ============================ Admin: catálogo y ajustes ============================

const price = (fd: FormData) => {
  const p = parseBs(text(fd.get("price")));
  return p !== null && p > 0 && p <= MAX_PRICE_CENTS ? p : null;
};
const int = (fd: FormData, k: string, min: number, max: number) => {
  const n = parseInt(text(fd.get(k)), 10);
  return Number.isInteger(n) && n >= min && n <= max ? n : null;
};

export async function savePack(fd: FormData) {
  await requireAdmin();
  const name = text(fd.get("name")).slice(0, 60);
  const credits = int(fd, "credits", 1, 100_000);
  const p = price(fd);
  if (name.length < 2 || credits === null || p === null) return;
  await db.aiPack.create({ data: { name, credits, price: p } });
  revalidatePath("/admin/ia");
  revalidatePath("/creditos");
}

export async function savePlan(fd: FormData) {
  await requireAdmin();
  const name = text(fd.get("name")).slice(0, 60);
  const dailyLimit = int(fd, "dailyLimit", 1, 1000);
  const days = int(fd, "days", 1, 365);
  const p = price(fd);
  if (name.length < 2 || dailyLimit === null || days === null || p === null) return;
  await db.aiPlan.create({ data: { name, dailyLimit, days, price: p } });
  revalidatePath("/admin/ia");
  revalidatePath("/creditos");
}

export async function toggleAiItem(kind: "pack" | "plan", id: string) {
  await requireAdmin();
  if (kind === "pack") {
    const x = await db.aiPack.findUnique({ where: { id } });
    if (x) await db.aiPack.update({ where: { id }, data: { active: !x.active } });
  } else {
    const x = await db.aiPlan.findUnique({ where: { id } });
    if (x) await db.aiPlan.update({ where: { id }, data: { active: !x.active } });
  }
  revalidatePath("/admin/ia");
  revalidatePath("/creditos");
}

export async function deleteAiItem(kind: "pack" | "plan", id: string) {
  await requireAdmin();
  // Los pedidos guardan una copia: borrar el paquete no afecta lo ya comprado
  if (kind === "pack") await db.aiPack.deleteMany({ where: { id } });
  else await db.aiPlan.deleteMany({ where: { id } });
  revalidatePath("/admin/ia");
  revalidatePath("/creditos");
}

/** Crea paquetes y planes de ejemplo (ajusta los precios a lo que te cuesta la IA). */
export async function seedAiCatalog() {
  await requireAdmin();
  if ((await db.aiPack.count()) === 0)
    await db.aiPack.createMany({
      data: [
        { name: "10 consultas", credits: 10, price: 500, position: 1 },
        { name: "30 consultas", credits: 30, price: 1200, position: 2 },
        { name: "100 consultas", credits: 100, price: 3000, position: 3 },
      ],
    });
  if ((await db.aiPlan.count()) === 0)
    await db.aiPlan.createMany({
      data: [
        { name: "Estudiante", dailyLimit: 20, days: 30, price: 2500, position: 1 },
        { name: "Intensivo", dailyLimit: 50, days: 30, price: 4500, position: 2 },
      ],
    });
  revalidatePath("/admin/ia");
  revalidatePath("/creditos");
}

export async function saveAiProviders(fd: FormData) {
  await requireAdmin();
  await setSetting("aiEnabled", fd.get("aiEnabled") === "on" ? "1" : "0");
  await setSetting("aiGemini", fd.get("aiGemini") === "on" ? "1" : "0");
  await setSetting("aiDeepseek", fd.get("aiDeepseek") === "on" ? "1" : "0");
  await setSetting("aiGroq", fd.get("aiGroq") === "on" ? "1" : "0");
  const def = text(fd.get("aiDefault"));
  await setSetting("aiDefault", isProvider(def) ? def : "gemini");
  const daily = int(fd, "aiDailyFree", 0, 100);
  if (daily !== null) await setSetting("aiDailyFree", String(daily));
  revalidatePath("/", "layout");
}

export async function setAiSales(enabled: boolean) {
  await requireAdmin();
  await setSetting("aiSalesEnabled", enabled ? "1" : "0");
  revalidatePath("/", "layout");
}

// ============================ Admin: ajustes manuales y anulaciones ============================

/** Regalar o asignar un plan del catálogo a un usuario (por ejemplo si pagó por WhatsApp). No genera ingresos. */
export async function grantAiPlan(userId: string, fd: FormData) {
  await requireAdmin();
  const plan = await db.aiPlan.findUnique({ where: { id: text(fd.get("planId")) } });
  if (!plan || !(await db.user.findUnique({ where: { id: userId }, select: { id: true } }))) return;
  await extendPlan(userId, plan.dailyLimit, plan.days);
  await notify(userId, { type: "PAYMENT", title: `Plan activado: ${plan.dailyLimit} consultas por día`, body: `${plan.name} · ${plan.days} días`, href: "/creditos" });
  revalidatePath("/admin/usuarios");
  revalidatePath("/creditos");
}

/** Termina el plan de un usuario ahora mismo (vuelve al cupo gratis). Sus créditos sueltos no se tocan. */
export async function cancelAiPlan(userId: string) {
  await requireAdmin();
  const u = await db.user.findUnique({ where: { id: userId }, select: { aiPlanUntil: true } });
  if (!u?.aiPlanUntil) return;
  await db.user.update({ where: { id: userId }, data: { aiPlanUntil: null, aiPlanDaily: 0 } });
  await notify(userId, { type: "PAYMENT", title: "Tu plan de IA fue cancelado", body: "Volviste al cupo gratis diario. Escríbenos si es un error.", href: "/creditos" });
  revalidatePath("/admin/usuarios");
  revalidatePath("/creditos");
}

/**
 * Anula una compra ya confirmada (pago falso, devolución…): revierte lo que dio y la saca de los ingresos.
 *  - Créditos: se restan los de la compra (si ya gastó algunos, queda en 0, nunca negativo).
 *  - Plan: se le quitan los días de esa compra; si el plan queda vencido, vuelve al cupo gratis.
 */
export async function revokeAiOrder(id: string, fd: FormData) {
  await requireAdmin();
  const reason = text(fd.get("reason")).slice(0, 200) || "Compra anulada por el administrador";
  const done = await db.aiOrder.updateMany({ where: { id, status: "PAID" }, data: { status: "REVOKED", resolvedAt: new Date(), rejectReason: reason } });
  if (done.count === 0) return;
  const o = await db.aiOrder.findUniqueOrThrow({ where: { id } });
  const u = await db.user.findUniqueOrThrow({ where: { id: o.userId }, select: { aiCredits: true, aiPlanUntil: true } });

  if (o.kind === "CREDITS") {
    await db.user.update({ where: { id: o.userId }, data: { aiCredits: Math.max(0, u.aiCredits - o.credits) } });
  } else if (u.aiPlanUntil) {
    const until = u.aiPlanUntil.getTime() - o.planDays * DAY;
    await db.user.update({
      where: { id: o.userId },
      data: until > Date.now() ? { aiPlanUntil: new Date(until) } : { aiPlanUntil: null, aiPlanDaily: 0 },
    });
  }
  await notify(o.userId, { type: "PAYMENT", title: "Compra de IA anulada", body: `${o.itemName} — ${reason}`, href: "/creditos" });
  revalidatePath("/admin/pagos");
  revalidatePath("/admin/ganancias");
  revalidatePath("/admin/usuarios");
  revalidatePath("/creditos");
}
