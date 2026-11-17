"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireAdmin, requireUser } from "@/lib/auth";
import { saveFile, deleteStored } from "@/lib/storage";
import { getSettings, setSetting } from "@/lib/settings";
import { getWallet } from "@/lib/wallet";
import { parseBs, splitAmount } from "@/lib/money";
import { fileMatchesExt, IMAGE_EXT } from "@/lib/file-sniff";
import { notify } from "@/lib/notify";
import { HOUR, TOO_MANY, consume } from "@/lib/rate-limit";
import type { FormState } from "./auth";

const RECEIPT_TYPES = ["image/png", "image/jpeg", "image/webp", "application/pdf"];
const text = (v: FormDataEntryValue | null) => String(v ?? "").trim();

// ---------------- Comprador ----------------

export async function createPurchase(_: FormState, fd: FormData): Promise<FormState> {
  const me = await requireUser();
  if (!(await getSettings()).salesEnabled) return { error: "Las ventas no están activas por ahora" };
  if (!consume(`buy:${me.id}`, 10, HOUR)) return { error: TOO_MANY };
  const noteId = text(fd.get("noteId"));
  const reference = text(fd.get("reference")).slice(0, 80) || null;
  const file = fd.get("receipt");

  if (!(file instanceof File) || file.size === 0) return { error: "Sube la captura de tu comprobante de pago" };
  if (!RECEIPT_TYPES.includes(file.type)) return { error: "El comprobante debe ser imagen (PNG/JPG/WebP) o PDF" };
  if (file.size > 5 * 1024 * 1024) return { error: "El comprobante no debe pasar de 5 MB" };
  if (!(await fileMatchesExt(file, IMAGE_EXT[file.type]))) return { error: "El comprobante no es un archivo válido" };

  const note = await db.note.findUnique({ where: { id: noteId } });
  if (!note || note.status !== "APPROVED" || note.price <= 0) return { error: "Este apunte no está a la venta" };
  if (note.authorId === me.id) return { error: "No puedes comprar tu propio apunte" };

  const existing = await db.purchase.findUnique({ where: { buyerId_noteId: { buyerId: me.id, noteId } } });
  if (existing?.status === "PAID") return { error: "Ya compraste este apunte" };
  if (existing?.status === "PENDING") return { error: "Ya enviaste un comprobante; está en revisión" };

  const { authorPercent } = await getSettings();
  const split = splitAmount(note.price, authorPercent);
  const receipt = await saveFile(file, "receipts");

  if (existing) {
    // Compra rechazada antes: se reintenta con un comprobante nuevo
    await deleteStored(existing.receipt);
    await db.purchase.update({
      where: { id: existing.id },
      data: { amount: note.price, ...split, status: "PENDING", receipt, reference, rejectReason: null, resolvedAt: null },
    });
  } else {
    await db.purchase.create({
      data: { noteId, buyerId: me.id, amount: note.price, ...split, receipt, reference },
    });
  }
  revalidatePath(`/apuntes/${noteId}`);
  revalidatePath("/admin/pagos");
  return { ok: "¡Comprobante enviado! Lo revisaremos y te daremos acceso apenas se confirme el pago." };
}

// ---------------- Autor: retiros ----------------

export async function requestWithdrawal(_: FormState, fd: FormData): Promise<FormState> {
  const me = await requireUser();
  if (!consume(`withdraw:${me.id}`, 5, HOUR)) return { error: TOO_MANY };
  const amount = parseBs(text(fd.get("amount")));
  const payout = text(fd.get("payout")).slice(0, 300);
  const { minWithdrawal } = await getSettings();
  const values = { amount: text(fd.get("amount")), payout };

  if (amount === null || amount <= 0) return { error: "Monto inválido", values };
  if (amount < minWithdrawal) return { error: `El retiro mínimo es Bs ${(minWithdrawal / 100).toFixed(2)}`, values };
  if (payout.length < 6)
    return { error: "Indica dónde quieres recibir el pago (banco y cuenta, o Tigo Money y número)", values };

  // El saldo se verifica y el retiro se crea en la misma transacción
  const ok = await db.$transaction(async (tx) => {
    const w = await getWallet(me.id, tx);
    if (amount > w.available) return false;
    await tx.withdrawal.create({ data: { userId: me.id, amount, payout } });
    return true;
  });
  if (!ok) return { error: "No tienes saldo suficiente", values };

  revalidatePath("/perfil/billetera");
  revalidatePath("/admin/ganancias");
  return { ok: "Solicitud enviada. Te pagaremos y la marcaremos como pagada." };
}

// ---------------- Admin: pagos ----------------

export async function confirmPurchase(id: string) {
  await requireAdmin();
  // updateMany con status PENDING evita confirmar dos veces la misma compra
  const done = await db.purchase.updateMany({ where: { id, status: "PENDING" }, data: { status: "PAID", resolvedAt: new Date() } });
  if (done.count > 0) {
    const p = await db.purchase.findUnique({ where: { id }, include: { note: { select: { id: true, title: true, authorId: true } } } });
    if (p) {
      await notify(p.buyerId, { type: "PAYMENT", title: "Pago confirmado", body: p.note.title, href: `/apuntes/${p.note.id}` });
      await notify(p.note.authorId, { type: "PAYMENT", title: "¡Vendiste un apunte!", body: p.note.title, href: "/perfil/billetera" });
    }
  }
  revalidatePath("/admin/pagos");
  revalidatePath("/admin/ganancias");
}

export async function rejectPurchase(id: string, fd: FormData) {
  await requireAdmin();
  const reason = text(fd.get("reason")) || "No pudimos verificar el pago";
  const done = await db.purchase.updateMany({ where: { id, status: "PENDING" }, data: { status: "REJECTED", resolvedAt: new Date(), rejectReason: reason } });
  if (done.count > 0) {
    const p = await db.purchase.findUnique({ where: { id }, include: { note: { select: { id: true, title: true } } } });
    if (p) await notify(p.buyerId, { type: "PAYMENT", title: "Pago rechazado", body: `${p.note.title} — ${reason}`, href: `/comprar/${p.note.id}` });
  }
  revalidatePath("/admin/pagos");
}

// ---------------- Admin: retiros y ajustes ----------------

export async function payWithdrawal(id: string) {
  await requireAdmin();
  const done = await db.withdrawal.updateMany({ where: { id, status: "PENDING" }, data: { status: "PAID", resolvedAt: new Date() } });
  if (done.count > 0) {
    const w = await db.withdrawal.findUnique({ where: { id } });
    if (w) await notify(w.userId, { type: "PAYOUT", title: "Te pagamos tu retiro", body: `Bs ${(w.amount / 100).toFixed(2)}`, href: "/perfil/billetera" });
  }
  revalidatePath("/admin/ganancias");
}

export async function rejectWithdrawal(id: string, fd: FormData) {
  await requireAdmin();
  const done = await db.withdrawal.updateMany({
    where: { id, status: "PENDING" },
    data: { status: "REJECTED", resolvedAt: new Date(), note: text(fd.get("reason")) || null },
  });
  if (done.count > 0) {
    const w = await db.withdrawal.findUnique({ where: { id } });
    if (w) await notify(w.userId, { type: "PAYOUT", title: "Retiro rechazado", body: w.note ?? "El saldo volvió a tu billetera", href: "/perfil/billetera" });
  }
  revalidatePath("/admin/ganancias");
}

export async function saveSettings(_: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const percent = parseInt(text(fd.get("authorPercent")), 10);
  const min = parseBs(text(fd.get("minWithdrawal")));
  if (!Number.isFinite(percent) || percent < 0 || percent > 100) return { error: "El porcentaje del autor debe estar entre 0 y 100" };
  if (min === null) return { error: "Retiro mínimo inválido" };

  await setSetting("authorPercent", String(percent));
  await setSetting("minWithdrawal", String(min));
  revalidatePath("/", "layout");
  return { ok: "Ajustes guardados. El nuevo reparto aplica a las compras nuevas." };
}

// ---------------- Admin: métodos de pago (QR y transferencia) ----------------

export async function savePaymentMethods(_: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const qrOn = fd.get("qrEnabled") === "1";
  const bankOn = fd.get("bankEnabled") === "1";
  const cur = await getSettings();

  // Los campos solo vienen si su sección estaba abierta: lo que no llega no se borra
  const qr = fd.get("paymentQr");
  if (qr instanceof File && qr.size > 0) {
    if (!["image/png", "image/jpeg", "image/webp"].includes(qr.type)) return { error: "El QR debe ser PNG, JPG o WebP" };
    if (qr.size > 2 * 1024 * 1024) return { error: "El QR no debe pasar de 2 MB" };
    if (!(await fileMatchesExt(qr, IMAGE_EXT[qr.type]))) return { error: "El QR no es una imagen válida" };
    const old = cur.paymentQr;
    await setSetting("paymentQr", await saveFile(qr, "settings"));
    if (old) await deleteStored(old);
  }
  if (qrOn && !cur.paymentQr && !(qr instanceof File && qr.size > 0)) return { error: "Sube la imagen del QR o desactiva el pago por QR." };

  if (fd.has("bankName")) {
    const name = text(fd.get("bankName")).slice(0, 60);
    const account = text(fd.get("bankAccount")).replace(/[^\d\-\s]/g, "").slice(0, 40);
    const holder = text(fd.get("bankHolder")).slice(0, 80);
    if (bankOn && (!name || !account || !holder)) return { error: "Completa banco, número de cuenta y titular, o desactiva la transferencia." };
    await setSetting("bankName", name);
    await setSetting("bankAccount", account);
    await setSetting("bankHolder", holder);
    await setSetting("bankDocument", text(fd.get("bankDocument")).slice(0, 20));
    const type = text(fd.get("bankAccountType"));
    await setSetting("bankAccountType", ["Caja de ahorro", "Cuenta corriente"].includes(type) ? type : "Caja de ahorro");
  } else if (bankOn && !cur.hasBank) {
    return { error: "Completa los datos de la cuenta bancaria." };
  }
  if (!qrOn && !bankOn) return { error: "Activa al menos un método de pago (QR o transferencia)." };

  await setSetting("qrEnabled", qrOn ? "1" : "0");
  await setSetting("bankEnabled", bankOn ? "1" : "0");
  if (fd.has("paymentInstructions")) await setSetting("paymentInstructions", text(fd.get("paymentInstructions")).slice(0, 500));
  revalidatePath("/", "layout");
  return { ok: "Métodos de pago guardados." };
}

// ---------------- Admin: interruptor de ventas ----------------

export async function setSalesEnabled(enabled: boolean) {
  await requireAdmin();
  await setSetting("salesEnabled", enabled ? "1" : "0");
  revalidatePath("/", "layout");
}
