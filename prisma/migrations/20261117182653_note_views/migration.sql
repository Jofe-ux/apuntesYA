-- CreateTable
CREATE TABLE "NoteView" (
    "id" TEXT NOT NULL,
    "noteId" TEXT NOT NULL,
    "viewer" TEXT NOT NULL,
    "day" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "NoteView_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "NoteView_createdAt_idx" ON "NoteView"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "NoteView_noteId_viewer_day_key" ON "NoteView"("noteId", "viewer", "day");
