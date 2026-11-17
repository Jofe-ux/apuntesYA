import "server-only";
import { execFile } from "child_process";
import { mkdtemp, readFile, rm, writeFile } from "fs/promises";
import { tmpdir } from "os";
import path from "path";
import { promisify } from "util";
import sharp from "sharp";
import { saveBuffer } from "./storage";
import { extOf, isImage, isPdf } from "./formats";
import { textFromBuffer, tidy } from "./extract-text";

const run = promisify(execFile);
const WIDTH = 720; // ancho de la miniatura en px

/** Imagen → WebP reducido. */
async function fromImage(data: Buffer) {
  // limitInputPixels corta las "bombas de descompresión" (imágenes diminutas en bytes pero gigantes en píxeles)
  return sharp(data, { limitInputPixels: 40_000_000 }).rotate().resize({ width: WIDTH, withoutEnlargement: true }).webp({ quality: 78 }).toBuffer();
}

/** Primera página de un PDF → WebP (pdf.js + canvas nativo, sin binarios externos). */
async function fromPdf(data: Buffer) {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const { createCanvas } = await import("@napi-rs/canvas");
  const task = pdfjs.getDocument({
    data: new Uint8Array(data),
    useSystemFonts: true,
    verbosity: 0,
  });
  const doc = await task.promise;
  try {
    const page = await doc.getPage(1);
    const base = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({ scale: WIDTH / base.width });
    const canvas = createCanvas(Math.ceil(viewport.width), Math.ceil(viewport.height));
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({
      canvasContext: ctx as unknown as CanvasRenderingContext2D,
      canvas: canvas as unknown as HTMLCanvasElement,
      viewport,
    }).promise;
    return sharp(canvas.toBuffer("image/png"), { limitInputPixels: 40_000_000 }).webp({ quality: 78 }).toBuffer();
  } finally {
    await task.destroy();
  }
}

/** Word/Excel/PowerPoint → PDF con LibreOffice (si está instalado) → miniatura. */
async function fromOffice(data: Buffer, originalName: string) {
  // DISABLE_LIBREOFFICE=1: servidores con poca memoria (<1 GB) donde LibreOffice podría tumbar la web
  if (process.env.DISABLE_LIBREOFFICE === "1") throw new Error("LibreOffice desactivado");
  const bin = process.env.SOFFICE_PATH || "soffice";
  const dir = await mkdtemp(path.join(tmpdir(), "apuntesya-"));
  try {
    const ext = path.extname(originalName).toLowerCase() || ".docx";
    const input = path.join(dir, `in${ext}`);
    await writeFile(input, data);
    await run(bin, ["--headless", "--convert-to", "pdf", "--outdir", dir, input], { timeout: 60_000 });
    return await fromPdf(await readFile(path.join(dir, "in.pdf")));
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

/** Sin LibreOffice: dibuja una "hoja" con el comienzo del texto del documento (Word/PowerPoint/Excel). */
async function fromText(data: Buffer, originalName: string) {
  const raw = await textFromBuffer(data, extOf(originalName));
  const text = tidy(raw ?? "", 3000);
  if (text.length < 10) throw new Error("sin texto legible");
  const { createCanvas } = await import("@napi-rs/canvas");
  const W = WIDTH * 2, H = Math.round(W * 1.3), M = 84, size = 39, lh = 57;
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#1f2937";
  ctx.font = `${size}px sans-serif`;
  let y = M + size;
  outer: for (const para of text.split("\n")) {
    let line = "";
    for (const word of para.split(" ")) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > W - 2 * M && line) {
        ctx.fillText(line, M, y);
        y += lh;
        if (y > H - M) break outer;
        line = word;
      } else line = test;
    }
    if (line) { ctx.fillText(line, M, y); y += lh; }
    if (y > H - M) break;
  }
  return sharp(canvas.toBuffer("image/png"), { limitInputPixels: 40_000_000 }).resize({ width: WIDTH }).webp({ quality: 80 }).toBuffer();
}

/**
 * Genera y guarda la miniatura. Devuelve el nombre guardado o null si no se pudo
 * (formato sin soporte, LibreOffice ausente, archivo dañado…). Nunca lanza:
 * un apunte sin miniatura sigue funcionando y muestra un icono.
 */
export async function makeThumbnail(data: Buffer, mimeType: string, originalName: string): Promise<string | null> {
  try {
    const work = isImage(mimeType)
      ? fromImage(data)
      : isPdf(mimeType)
        ? fromPdf(data)
        : mimeType !== "text/plain"
          ? fromOffice(data, originalName).catch(() => fromText(data, originalName))
          : null;
    if (!work) return null;
    // Un PDF malicioso podría colgar el render: tope de 20 s
    const webp = await Promise.race([
      work,
      new Promise<never>((_, rej) => setTimeout(() => rej(new Error("tiempo agotado")), 20_000)),
    ]);
    return await saveBuffer(webp, "thumbs", ".webp");
  } catch (e) {
    console.warn(`[thumbnail] no se pudo generar para ${originalName}:`, e instanceof Error ? e.message : e);
    return null;
  }
}
