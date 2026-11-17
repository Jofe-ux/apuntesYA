import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { appUrl } from "@/lib/mail";

export const dynamic = "force-dynamic"; // los apuntes cambian a diario

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = appUrl();
  const [notes, unis] = await Promise.all([
    db.note.findMany({ where: { status: "APPROVED" }, orderBy: { createdAt: "desc" }, take: 5000, select: { id: true, createdAt: true } }),
    db.university.findMany({ where: { approved: true }, select: { id: true } }),
  ]);
  return [
    { url: base, changeFrequency: "daily", priority: 1 },
    { url: `${base}/explorar`, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/universidades`, changeFrequency: "weekly", priority: 0.6 },
    { url: `${base}/ayuda`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${base}/terminos`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${base}/privacidad`, changeFrequency: "yearly", priority: 0.2 },
    ...unis.map((u) => ({ url: `${base}/explorar?universityId=${u.id}`, changeFrequency: "daily" as const, priority: 0.7 })),
    ...notes.map((n) => ({ url: `${base}/apuntes/${n.id}`, lastModified: n.createdAt, changeFrequency: "weekly" as const, priority: 0.8 })),
  ];
}
