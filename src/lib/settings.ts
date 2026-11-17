import "server-only";
import { cache } from "react";
import { db } from "./db";

export const SETTING_DEFAULTS = {
  salesEnabled: "0", // "1" = se pueden poner precios y comprar; "0" = todo gratis (inicio)
  aiEnabled: "1", // interruptor general de la IA
  aiDailyFree: "5", // consultas gratis por usuario y día
  aiGemini: "1", // el estudiante puede elegir Gemini
  aiDeepseek: "1", // ...o DeepSeek
  aiGroq: "1", // ...o Groq (Llama)
  aiDefault: "gemini", // proveedor preseleccionado
  aiSalesEnabled: "0", // venta de créditos y planes de IA (apagada al inicio)
  legalName: "ApuntesYA", // nombre del titular que aparece en los textos legales
  contactEmail: "", // correo de contacto y de reclamos de derechos de autor
  termsContent: "", // vacío = plantilla por defecto
  privacyContent: "",
  legalUpdatedAt: "", // fecha (ISO) de la última edición de los textos
  authorPercent: "70", // % de cada venta que recibe el autor
  minWithdrawal: "5000", // centavos: Bs 50
  paymentInstructions: "Paga el monto exacto por QR o transferencia y sube la captura del comprobante.",
  paymentQr: "", // archivo guardado del QR de la plataforma
  qrEnabled: "1", // mostrar el pago por QR
  bankEnabled: "0", // mostrar el pago por transferencia bancaria
  bankName: "", // banco (BNB, Mercantil Santa Cruz, BCP, Banco Unión, Ganadero…)
  bankAccountType: "Caja de ahorro",
  bankAccount: "", // número de cuenta
  bankHolder: "", // titular
  bankDocument: "", // CI o NIT del titular (opcional)
} as const;

export type SettingKey = keyof typeof SETTING_DEFAULTS;

export const getSettings = cache(async () => {
  return withPayment(await readSettings());
});

/** Métodos de cobro realmente utilizables (con sus datos completos). */
function withPayment<T extends Awaited<ReturnType<typeof readSettings>>>(s: T) {
  const hasQr = s.qrEnabled && !!s.paymentQr;
  const hasBank = s.bankEnabled && !!s.bankName && !!s.bankAccount && !!s.bankHolder;
  return { ...s, hasQr, hasBank, hasPayment: hasQr || hasBank };
}

async function readSettings() {
  const rows = await db.setting.findMany();
  const map: Record<string, string> = { ...SETTING_DEFAULTS };
  for (const r of rows) map[r.key] = r.value;
  const authorPercent = Math.min(100, Math.max(0, parseInt(map.authorPercent, 10) || 70));
  return {
    salesEnabled: map.salesEnabled === "1",
    aiEnabled: map.aiEnabled !== "0",
    aiDailyFree: Math.min(100, Math.max(0, parseInt(map.aiDailyFree, 10) || 0)),
    aiGemini: map.aiGemini !== "0",
    aiDeepseek: map.aiDeepseek !== "0",
    aiGroq: map.aiGroq !== "0",
    aiDefault: (["gemini", "groq", "deepseek"].includes(map.aiDefault) ? map.aiDefault : "gemini") as "gemini" | "groq" | "deepseek",
    aiSalesEnabled: map.aiSalesEnabled === "1",
    legalName: map.legalName.trim() || "ApuntesYA",
    contactEmail: map.contactEmail.trim(),
    termsContent: map.termsContent,
    privacyContent: map.privacyContent,
    legalUpdatedAt: map.legalUpdatedAt,
    authorPercent,
    minWithdrawal: parseInt(map.minWithdrawal, 10) || 5000,
    paymentInstructions: map.paymentInstructions,
    paymentQr: map.paymentQr,
    qrEnabled: map.qrEnabled !== "0",
    bankEnabled: map.bankEnabled === "1",
    bankName: map.bankName.trim(),
    bankAccountType: map.bankAccountType.trim() || "Caja de ahorro",
    bankAccount: map.bankAccount.trim(),
    bankHolder: map.bankHolder.trim(),
    bankDocument: map.bankDocument.trim(),
  };
}

export async function setSetting(key: SettingKey, value: string) {
  await db.setting.upsert({ where: { key }, update: { value }, create: { key, value } });
}
