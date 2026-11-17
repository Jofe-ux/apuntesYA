"use client";

import { useState } from "react";
import { Avatar } from "./Avatar";

/** Selector de foto de perfil con vista previa pequeña de la imagen elegida. */
export function AvatarPicker({ username, hasAvatar }: { username: string; hasAvatar: boolean }) {
  const [preview, setPreview] = useState<string | null>(null);
  const [name, setName] = useState("");

  function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    setPreview((old) => {
      if (old) URL.revokeObjectURL(old);
      return f ? URL.createObjectURL(f) : null;
    });
    setName(f?.name ?? "");
  }

  return (
    <div>
      <label className="label" htmlFor="avatar">
        Foto de perfil <span className="text-ink-3">(PNG/JPG, máx. 2 MB)</span>
      </label>
      <div className="flex items-center gap-3">
        <span className="relative shrink-0">
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt="Vista previa de la foto elegida" className="size-14 rounded-full object-cover ring-2 ring-brand" />
          ) : (
            <Avatar username={username} hasAvatar={hasAvatar} size={56} />
          )}
          {preview && <span className="absolute -bottom-1 -right-1 rounded-full bg-brand px-1.5 text-[10px] font-bold text-on-brand">nueva</span>}
        </span>
        <div className="min-w-0 flex-1">
          <input id="avatar" name="avatar" type="file" accept="image/png,image/jpeg,image/webp" onChange={onChange} className="input" />
          {name && <p className="mt-1 truncate text-xs text-ink-2">{name} · se guardará al pulsar “Guardar cambios”</p>}
        </div>
      </div>
    </div>
  );
}
