import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { getCatalogTree } from "@/lib/queries";
import { getSettings } from "@/lib/settings";
import { UploadForm } from "@/components/UploadForm";

export const metadata = { title: "Subir apunte" };

export default async function UploadPage({ searchParams }: PageProps<"/subir">) {
  await requireUser();
  const sp = await searchParams;
  const [tree, { authorPercent, salesEnabled }] = await Promise.all([getCatalogTree(), getSettings()]);
  // ?pedido=ID: viene de un pedido de apunte; se prellena título y materia
  const pedido = typeof sp.pedido === "string" ? sp.pedido : "";
  const req = pedido
    ? await db.noteRequest.findFirst({
        where: { id: pedido, status: "OPEN" },
        include: { subject: { include: { career: { include: { faculty: true } } } } },
      })
    : null;
  const request = req
    ? {
        id: req.id,
        title: req.title,
        defaults: req.subject
          ? {
              universityId: req.subject.career.faculty.universityId,
              facultyId: req.subject.career.facultyId,
              careerId: req.subject.careerId,
              subjectId: req.subjectId ?? undefined,
            }
          : { universityId: req.universityId ?? undefined },
      }
    : undefined;
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <h1 className="text-2xl font-bold">Subir un apunte</h1>
      {request && (
        <p className="rounded-lg bg-brand-soft px-3 py-2 text-sm text-brand-ink">
          Estás respondiendo un pedido: <strong>{request.title}</strong>. Cuando se publique, avisaremos a quien lo pidió.
        </p>
      )}
      <UploadForm tree={tree} authorPercent={authorPercent} salesEnabled={salesEnabled} request={request} />
    </div>
  );
}
