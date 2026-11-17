// Avatar sin dependencias de servidor: se usa tanto en el shell (cliente) como en páginas.
export function Avatar({ username, hasAvatar, size = 40 }: { username: string; hasAvatar: boolean; size?: number }) {
  if (hasAvatar)
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={`/api/avatar/${encodeURIComponent(username)}`}
        alt=""
        width={size}
        height={size}
        className="shrink-0 rounded-full object-cover"
        style={{ width: size, height: size }}
      />
    );
  return (
    <span
      aria-hidden
      className="inline-flex shrink-0 items-center justify-center rounded-full bg-brand-soft font-semibold text-brand-ink"
      style={{ width: size, height: size, fontSize: size * 0.42 }}
    >
      {username.slice(0, 1).toUpperCase()}
    </span>
  );
}
