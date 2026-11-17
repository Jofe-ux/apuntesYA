import "server-only";
import { mkdir, writeFile, readFile, unlink } from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

/**
 * Almacenamiento de archivos con dos modos, mismas funciones:
 *  - Cloudflare R2 (si defines R2_BUCKET, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY y R2_ACCOUNT_ID):
 *    para producción en Render/Vercel, donde el disco se borra. El bucket es privado: no hay enlaces
 *    públicos, solo este servidor lee los archivos, después de comprobar que el usuario tiene permiso.
 *  - Disco local (carpeta uploads/): para desarrollo y para un VPS.
 * R2 usa la API de S3, así que también sirve cualquier otro almacenamiento compatible (R2_ENDPOINT).
 */
const bucket = process.env.R2_BUCKET;
const endpoint = process.env.R2_ENDPOINT ?? (process.env.R2_ACCOUNT_ID ? `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com` : undefined);
const cloud = !!(bucket && endpoint && process.env.R2_ACCESS_KEY_ID && process.env.R2_SECRET_ACCESS_KEY);
export const storageMode = cloud ? "r2" : "local";

const s3 = cloud
  ? new S3Client({
      region: "auto",
      endpoint,
      forcePathStyle: !!process.env.R2_ENDPOINT, // un endpoint propio (pruebas, MinIO) suele ir con el bucket en la ruta
      credentials: { accessKeyId: process.env.R2_ACCESS_KEY_ID!, secretAccessKey: process.env.R2_SECRET_ACCESS_KEY! },
    })
  : null;

const DIR = path.join(process.cwd(), "uploads");

async function write(data: Buffer, storedName: string) {
  if (s3) {
    await s3.send(new PutObjectCommand({ Bucket: bucket, Key: storedName, Body: data }));
    return;
  }
  const full = path.join(DIR, storedName);
  await mkdir(path.dirname(full), { recursive: true });
  await writeFile(full, data);
}

export async function saveFile(file: File, folder = "notes") {
  const ext = path.extname(file.name).toLowerCase().slice(0, 10);
  const storedName = `${folder}/${randomUUID()}${ext}`;
  await write(Buffer.from(await file.arrayBuffer()), storedName);
  return storedName;
}

export async function saveBuffer(data: Buffer, folder: string, ext: string) {
  const storedName = `${folder}/${randomUUID()}${ext}`;
  await write(data, storedName);
  return storedName;
}

export async function readStored(storedName: string) {
  if (s3) {
    if (storedName.includes("..")) throw new Error("Ruta inválida");
    const res = await s3.send(new GetObjectCommand({ Bucket: bucket, Key: storedName }));
    if (!res.Body) throw new Error("Archivo vacío");
    return Buffer.from(await res.Body.transformToByteArray());
  }
  const full = path.join(DIR, path.normalize(storedName));
  if (!full.startsWith(DIR + path.sep)) throw new Error("Ruta inválida");
  return readFile(full);
}

export async function deleteStored(storedName: string) {
  if (s3) {
    try {
      await s3.send(new DeleteObjectCommand({ Bucket: bucket, Key: storedName }));
    } catch {}
    return;
  }
  const full = path.join(DIR, path.normalize(storedName));
  if (!full.startsWith(DIR + path.sep)) return;
  try {
    await unlink(full);
  } catch {}
}
