"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { canAccessFiles } from "@/lib/access";
import { getSettings } from "@/lib/settings";
import { AiError, generate, isProvider, type AiKind } from "@/lib/ai";
import { AI_READABLE, MAX_STORED_CHARS, extractText, tidy } from "@/lib/extract-text";
import { aiNotices, availableProviders, getAiStatus, startOfBoliviaDay, type AiStatus } from "@/lib/ai-quota";
import { MINUTE, TOO_MANY, consume } from "@/lib/rate-limit";
import { extOf } from "@/lib/formats";

export type { AiStatus };
export type AiResponse =
  | { ok: true; kind: AiKind; data: unknown; cached: boolean; status: AiStatus; provider?: string; fallbackFrom?: string }
  | { ok: false; error: string; status?: AiStatus };

const KINDS: AiKind[] = ["summary", "quiz", "flashcards", "ask"];
const PROMPT_CHARS = 24_000; // lo que realmente se envía a la IA (controla el costo)

/** Texto del apunte para la IA: se extrae una vez y se guarda en la base. */
async function noteText(note: { id: string; aiText: string | null; files: { storedName: string; originalName: string }[] }) {
  if (note.aiText) return note.aiText;
  let all = "";
  for (const f of note.files) {
    const ext = extOf(f.originalName);
    if (!AI_READABLE.includes(ext)) continue;
    try {
      // Un archivo defectuoso o malicioso no debe colgar el servidor: tope de 25 s
      const t = await Promise.race([
        extractText(f.storedName, ext),
        new Promise<null>((_, rej) => setTimeout(() => rej(new Error("tiempo agotado")), 25_000)),
      ]);
      if (t) all += tidy(t) + "\n\n";
    } catch (e) {
      console.warn("[ai] no se pudo leer", f.originalName, e instanceof Error ? e.message : e);
    }
    if (all.length >= MAX_STORED_CHARS) break;
  }
  const text = tidy(all);
  if (text.length >= 200) await db.note.update({ where: { id: note.id }, data: { aiText: text } });
  return text;
}

export async function runAi(noteId: string, kind: AiKind, question?: string, providerChoice?: string): Promise<AiResponse> {
  const me = await getCurrentUser();
  if (!me) return { ok: false, error: "Ingresa para usar la IA." };
  if (!KINDS.includes(kind)) return { ok: false, error: "Acción no válida." };

  const settings = await getSettings();
  if (!settings.aiEnabled) return { ok: false, error: "La IA está desactivada por ahora." };

  // El estudiante elige proveedor, pero solo entre los disponibles (configurados y activados)
  const providers = await availableProviders();
  if (providers.list.length === 0) return { ok: false, error: "La IA aún no está configurada." };
  const provider = isProvider(providerChoice) && providers.list.some((p) => p.id === providerChoice) ? providerChoice : providers.default;
  if (!provider) return { ok: false, error: "La IA aún no está configurada." };

  if (!consume(`ai:${me.id}`, 6, MINUTE)) return { ok: false, error: TOO_MANY };

  const q = (question ?? "").trim();
  if (kind === "ask" && (q.length < 3 || q.length > 500)) return { ok: false, error: "Escribe una pregunta de 3 a 500 caracteres." };

  const note = await db.note.findUnique({
    where: { id: noteId },
    include: { files: { orderBy: { position: "asc" }, select: { storedName: true, originalName: true } } },
  });
  if (!note || !(await canAccessFiles(note, me))) return { ok: false, error: "No tienes acceso a este apunte." };

  // 1) Resultado ya generado (por este mismo proveedor): gratis e instantáneo
  if (kind !== "ask") {
    const hit = await db.aiResult.findUnique({ where: { noteId_kind_provider: { noteId, kind, provider } } });
    if (hit) {
      try {
        return { ok: true, kind, data: JSON.parse(hit.content), cached: true, status: await getAiStatus(me.id) };
      } catch {
        await db.aiResult.delete({ where: { id: hit.id } }).catch(() => {}); // caché dañada: se regenera
      }
    }
  }

  // 2) Texto del apunte (antes de cobrar: un formato ilegible no cuesta nada)
  const text = await noteText(note);
  if (text.length < 200)
    return {
      ok: false,
      error: "No pude leer texto de este apunte. La IA funciona con PDF con texto, Word (.docx), PowerPoint (.pptx), Excel (.xlsx) y TXT; no con fotos ni PDF escaneados.",
    };

  // 3) Cuota: primero el cupo diario (gratis o de tu plan); si se agotó, créditos. Se reserva antes de llamar a la IA.
  const before = await getAiStatus(me.id);
  const dayStart = startOfBoliviaDay();
  let source: "FREE" | "CREDIT" | null = null;
  let usageId: string | null = null;

  if (before.freeLeft > 0) {
    const row = await db.aiUsage.create({ data: { userId: me.id, noteId, kind, provider, source: "FREE" } });
    // Revisión posterior: si dos solicitudes simultáneas se colaron, la última se cancela
    const now = await db.aiUsage.count({ where: { userId: me.id, source: "FREE", createdAt: { gte: dayStart } } });
    if (now > before.dailyFree) await db.aiUsage.delete({ where: { id: row.id } });
    else { source = "FREE"; usageId = row.id; }
  }
  if (!source) {
    const dec = await db.user.updateMany({ where: { id: me.id, aiCredits: { gt: 0 } }, data: { aiCredits: { decrement: 1 } } });
    if (dec.count === 1) {
      source = "CREDIT";
      usageId = (await db.aiUsage.create({ data: { userId: me.id, noteId, kind, provider, source: "CREDIT" } })).id;
    }
  }
  if (!source || !usageId)
    return {
      ok: false,
      error: `Ya usaste tus ${before.dailyFree} consultas de hoy. Se renuevan a medianoche (hora de Bolivia)${settings.aiSalesEnabled ? "; o consigue más en “IA y créditos”" : ""}.`,
      status: await getAiStatus(me.id),
    };

  // 4) Llamada a la IA. Si el motor elegido falla por causa del proveedor (cupo agotado, saturado, sin saldo,
  //    clave inválida), se prueba solo con los demás. Si ninguno responde, se devuelve la consulta (no se cobra).
  const order = [provider, ...providers.list.map((p) => p.id).filter((id) => id !== provider)];
  try {
    let out: Awaited<ReturnType<typeof generate>> | undefined;
    let usedProvider = provider;
    let firstError: unknown;
    for (const candidate of order) {
      try {
        out = await generate(candidate, kind, text.slice(0, PROMPT_CHARS), q);
        usedProvider = candidate;
        break;
      } catch (e) {
        firstError ??= e;
        if (!(e instanceof AiError && e.retryable)) throw e;
      }
    }
    if (!out) throw firstError;
    await db.aiUsage.update({ where: { id: usageId }, data: { provider: usedProvider, promptTokens: out.promptTokens, completionTokens: out.completionTokens } });
    if (kind !== "ask") {
      await db.aiResult.upsert({
        where: { noteId_kind_provider: { noteId, kind, provider: usedProvider } },
        update: { content: JSON.stringify(out.data) },
        create: { noteId, kind, provider: usedProvider, content: JSON.stringify(out.data) },
      });
    }
    const status = await getAiStatus(me.id);
    await aiNotices(me.id, status);
    revalidatePath("/", "layout"); // actualiza el contador de la barra superior
    return { ok: true, kind, data: out.data, cached: false, status, provider: usedProvider, fallbackFrom: usedProvider !== provider ? provider : undefined };
  } catch (e) {
    await db.aiUsage.delete({ where: { id: usageId } }).catch(() => {});
    if (source === "CREDIT") await db.user.update({ where: { id: me.id }, data: { aiCredits: { increment: 1 } } }).catch(() => {});
    return {
      ok: false,
      error: e instanceof AiError ? e.message : "Algo salió mal con la IA. No se descontó tu consulta.",
      status: await getAiStatus(me.id),
    };
  }
}
