// Formatos permitidos (validamos extensión Y mime declarado).
export const ALLOWED: Record<string, string> = {
  ".pdf": "application/pdf",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".doc": "application/msword",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".xls": "application/vnd.ms-excel",
  ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ".ppt": "application/vnd.ms-powerpoint",
  ".pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  ".txt": "text/plain",
};
// Topes de subida; se pueden bajar con NEXT_PUBLIC_MAX_FILE_MB / NEXT_PUBLIC_MAX_TOTAL_MB
export const MAX_FILE_MB = Number(process.env.NEXT_PUBLIC_MAX_FILE_MB) || 25;
export const MAX_FILES = 10;
export const MAX_TOTAL_MB = Number(process.env.NEXT_PUBLIC_MAX_TOTAL_MB) || 45; // debe ser menor que serverActions.bodySizeLimit (next.config.ts)
export const ACCEPT = Object.keys(ALLOWED).join(",");

export function extOf(name: string) {
  const i = name.lastIndexOf(".");
  return i < 0 ? "" : name.slice(i).toLowerCase();
}
export const isImage = (mime: string) => mime.startsWith("image/");
export const isPdf = (mime: string) => mime === "application/pdf";

export function prettySize(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
export function fileLabel(mime: string) {
  if (isPdf(mime)) return "PDF";
  if (isImage(mime)) return "Imagen";
  if (mime.includes("word")) return "Word";
  if (mime.includes("sheet") || mime.includes("excel")) return "Excel";
  if (mime.includes("presentation") || mime.includes("powerpoint")) return "PowerPoint";
  return "Archivo";
}
