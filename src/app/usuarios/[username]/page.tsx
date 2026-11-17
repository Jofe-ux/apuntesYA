import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { cardSelect } from "@/lib/queries";
import { Avatar, NoteCard } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { toggleFollow } from "@/actions/community";
import { uploadStreak } from "@/lib/badges";
import { BadgeGrid } from "@/components/Badges";
import { Flame, UserCheck, UserPlus } from "lucide-react";

export async function generateMetadata({ params }: PageProps<"/usuarios/[username]">) {
  const { username } = await params;
  return { title: `@${username}` };
}

export default async function UserPage({ params }: PageProps<"/usuarios/[username]">) {
  const { username } = await params;
  const user = await db.user.findUnique({
    where: { username },
    select: { id: true, username: true, avatar: true, active: true, createdAt: true, university: { select: { name: true } } },
  });
  if (!user || !user.active) notFound();

  const notes = await db.note.findMany({
    where: { authorId: user.id, status: "APPROVED" },
    orderBy: { createdAt: "desc" },
    select: cardSelect,
  });
  const me = await getCurrentUser();
  const [followers, badges, streak, iFollow] = await Promise.all([
    db.follow.count({ where: { authorId: user.id } }),
    db.userBadge.findMany({ where: { userId: user.id } }),
    uploadStreak(user.id),
    me && me.id !== user.id ? db.follow.findUnique({ where: { followerId_authorId: { followerId: me.id, authorId: user.id } } }) : null,
  ]);
  const views = notes.reduce((a, n) => a + n.views, 0);
  const downloads = notes.reduce((a, n) => a + n.downloads, 0);

  return (
    <div className="space-y-6">
      <div className="card flex items-center gap-4 p-5">
        <Avatar username={user.username} hasAvatar={!!user.avatar} size={72} />
        <div>
          <h1 className="text-xl font-bold">@{user.username}</h1>
          {user.university && <p className="text-sm text-ink-2">{user.university.name}</p>}
          <p className="text-sm text-ink-2">{notes.length} apuntes · {views} vistas · {downloads} descargas · {followers} {followers === 1 ? "seguidor" : "seguidores"}</p>
          {streak > 0 && (
            <p className="mt-1 inline-flex items-center gap-1 text-sm text-warn-ink">
              <Flame className="size-4" aria-hidden /> Racha de {streak} {streak === 1 ? "semana" : "semanas"}
            </p>
          )}
        </div>
        {me && me.id !== user.id && (
          <form action={toggleFollow.bind(null, user.id)} className="ml-auto">
            <button className={iFollow ? "btn-ghost" : "btn"} aria-pressed={!!iFollow}>
              {iFollow ? <UserCheck className="size-4" aria-hidden /> : <UserPlus className="size-4" aria-hidden />}
              {iFollow ? "Siguiendo" : "Seguir"}
            </button>
          </form>
        )}
      </div>
      {badges.length > 0 && (
        <section className="card space-y-3 p-5">
          <h2 className="font-semibold">Insignias</h2>
          <BadgeGrid earned={badges.map((b) => b.code)} />
        </section>
      )}
      {notes.length === 0 ? (
        <p className="card p-8 text-center text-ink-2">Este usuario aún no tiene apuntes publicados.</p>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {notes.map((n) => <NoteCard key={n.id} note={n} />)}
        </div>
      )}
    </div>
  );
}
