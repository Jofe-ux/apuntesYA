import "server-only";
import { unzipSync } from "fflate";
import { readStored } from "./storage";

// La IA lee texto. Sin OCR, las imágenes y los formatos antiguos binarios (.doc .xls .ppt) no se pueden leer.
export const AI_READABLE = [".pdf", ".docx", ".pptx", ".xlsx", ".txt"];
export const MAX_STORED_CHARS = 40_000;
const MAX_UNZIPPED = 25 * 1024 * 1024; // protege contra "zip bombs"

const decodeXml = (s: string) =>
  s
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&amp;/g, "&");

function unzipSelected(data: Buffer, want: (name: string) => boolean) {
  return unzipSync(new Uint8Array(data), {
    filter: (f) => {
      if (f.originalSize > MAX_UNZIPPED) throw new Error("archivo demasiado grande al descomprimir");
      return want(f.name);
    },
  });
}
const xmlText = (u8: Uint8Array) => new TextDecoder().decode(u8);

async function fromPdf(data: Buffer): Promise<string> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const task = pdfjs.getDocument({ data: new Uint8Array(data), useSystemFonts: true, verbosity: 0 });
  const doc = await task.promise;
  try {
    let out = "";
    const pages = Math.min(doc.numPages, 60);
    for (let i = 1; i <= pages && out.length < MAX_STORED_CHARS; i++) {
      const page = await doc.getPage(i);
      const content = await page.getTextContent();
      out += content.items.map((it) => ("str" in it ? it.str + (it.hasEOL ? "\n" : " ") : "")).join("") + "\n\n";
    }
    return out;
  } finally {
    await task.destroy();
  }
}

function fromDocx(data: Buffer) {
  const files = unzipSelected(data, (n) => n === "word/document.xml");
  const xml = xmlText(files["word/document.xml"] ?? new Uint8Array());
  return decodeXml(xml.replace(/<\/w:p>/g, "\n").replace(/<w:tab\/>/g, "\t").replace(/<[^>]+>/g, ""));
}

function fromPptx(data: Buffer) {
  const files = unzipSelected(data, (n) => /^ppt\/slides\/slide\d+\.xml$/.test(n));
  const names = Object.keys(files).sort((a, b) => Number(a.match(/\d+/)![0]) - Number(b.match(/\d+/)![0]));
  return names
    .map((n, i) => {
      const xml = xmlText(files[n]);
      const text = [...xml.matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((m) => decodeXml(m[1])).join(" ");
      return `Diapositiva ${i + 1}: ${text}`;
    })
    .join("\n");
}

function fromXlsx(data: Buffer) {
  const files = unzipSelected(data, (n) => n === "xl/sharedStrings.xml");
  const xml = xmlText(files["xl/sharedStrings.xml"] ?? new Uint8Array());
  return [...xml.matchAll(/<t[^>]*>([^<]*)<\/t>/g)].map((m) => decodeXml(m[1])).join("\n");
}

/** Texto plano de un archivo, o null si el formato no se puede leer. */
export async function extractText(storedName: string, ext: string): Promise<string | null> {
  return textFromBuffer(await readStored(storedName), ext);
}

export async function textFromBuffer(data: Buffer, ext: string): Promise<string | null> {
  switch (ext) {
    case ".txt": return data.toString("utf8");
    case ".pdf": return fromPdf(data);
    case ".docx": return fromDocx(data);
    case ".pptx": return fromPptx(data);
    case ".xlsx": return fromXlsx(data);
    default: return null;
  }
}

/** Limpia espacios y recorta. */
export function tidy(text: string, max = MAX_STORED_CHARS) {
  return text.replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim().slice(0, max);
}
