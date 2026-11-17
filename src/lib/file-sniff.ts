// Comprueba que el CONTENIDO del archivo corresponde a su extensión (los "magic bytes").
// La extensión y el tipo MIME los controla quien sube el archivo; los primeros bytes no se
// pueden falsear sin romper el formato. Evita, por ejemplo, un .exe o un .html renombrado a .pdf.

const starts = (b: Uint8Array, sig: number[], at = 0) => sig.every((v, i) => b[at + i] === v);
const ascii = (s: string) => [...s].map((c) => c.charCodeAt(0));

const OLE = [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]; // .doc .xls .ppt antiguos
const ZIP = [0x50, 0x4b, 0x03, 0x04]; // .docx .xlsx .pptx

export function sniffMatches(bytes: Uint8Array, ext: string): boolean {
  switch (ext) {
    case ".pdf":
      // Los lectores aceptan "%PDF-" dentro del primer KB
      for (let i = 0; i < Math.min(bytes.length, 1024) - 4; i++) if (starts(bytes, ascii("%PDF-"), i)) return true;
      return false;
    case ".png":
      return starts(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    case ".jpg":
    case ".jpeg":
      return starts(bytes, [0xff, 0xd8, 0xff]);
    case ".webp":
      return starts(bytes, ascii("RIFF")) && starts(bytes, ascii("WEBP"), 8);
    case ".docx":
    case ".xlsx":
    case ".pptx":
      return starts(bytes, ZIP);
    case ".doc":
    case ".xls":
    case ".ppt":
      return starts(bytes, OLE);
    case ".txt": {
      // Texto: sin bytes nulos (los binarios casi siempre los tienen)
      const n = Math.min(bytes.length, 4096);
      for (let i = 0; i < n; i++) if (bytes[i] === 0) return false;
      return true;
    }
    default:
      return false;
  }
}

/** Lee el inicio del archivo subido y lo valida contra la extensión indicada. */
export async function fileMatchesExt(file: File, ext: string) {
  const head = new Uint8Array(await file.slice(0, 4096).arrayBuffer());
  return sniffMatches(head, ext);
}

export const IMAGE_EXT: Record<string, string> = {
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/webp": ".webp",
  "application/pdf": ".pdf",
};
