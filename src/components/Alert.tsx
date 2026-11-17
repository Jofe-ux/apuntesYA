export function Alert({ error, ok }: { error?: string; ok?: string }) {
  if (error)
    return (
      <p role="alert" className="rounded-lg bg-bad-soft px-3 py-2 text-sm text-bad-ink">
        {error}
      </p>
    );
  if (ok)
    return (
      <p role="status" className="rounded-lg bg-good-soft px-3 py-2 text-sm text-good-ink">
        {ok}
      </p>
    );
  return null;
}
