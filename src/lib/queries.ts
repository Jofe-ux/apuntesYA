import "server-only";
import { db } from "./db";

export type CatalogTree = {
  id: string;
  name: string;
  faculties: {
    id: string;
    name: string;
    careers: { id: string; name: string; subjects: { id: string; name: string }[] }[];
  }[];
}[];

// Solo entradas aprobadas (las sugeridas por estudiantes esperan aprobación)
export async function getCatalogTree(): Promise<CatalogTree> {
  const unis = await db.university.findMany({
    where: { approved: true },
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      faculties: {
        where: { approved: true },
        orderBy: { name: "asc" },
        select: {
          id: true,
          name: true,
          careers: {
            where: { approved: true },
            orderBy: { name: "asc" },
            select: {
              id: true,
              name: true,
              subjects: { where: { approved: true }, orderBy: [{ semester: "asc" }, { name: "asc" }], select: { id: true, name: true } },
            },
          },
        },
      },
    },
  });
  return unis;
}

export const cardSelect = {
  id: true,
  title: true,
  views: true,
  downloads: true,
  featured: true,
  thumbnail: true,
  price: true,
  ratingSum: true,
  ratingCount: true,
  author: { select: { username: true, avatar: true } },
  subject: { select: { name: true } },
  career: { select: { name: true } },
  university: { select: { shortName: true, name: true } },
  files: { orderBy: { position: "asc" as const }, take: 1, select: { id: true, mimeType: true } },
};

/** Autores con más vistas en apuntes aprobados. */
export async function getTopAuthors(take: number) {
  const groups = await db.note.groupBy({
    by: ["authorId"],
    where: { status: "APPROVED" },
    _count: { _all: true },
    _sum: { views: true, downloads: true },
    orderBy: { _sum: { views: "desc" } },
    take,
  });
  const users = await db.user.findMany({
    where: { id: { in: groups.map((g) => g.authorId) }, active: true },
    select: { id: true, username: true, avatar: true, university: { select: { shortName: true, name: true } } },
  });
  return groups.flatMap((g) => {
    const u = users.find((x) => x.id === g.authorId);
    return u ? [{ ...u, notes: g._count._all, views: g._sum.views ?? 0, downloads: g._sum.downloads ?? 0 }] : [];
  });
}
