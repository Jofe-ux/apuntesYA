"use client";

import { useState } from "react";

const NEW = "__new";

type Props = {
  universities: { id: string; name: string }[];
  careers: { id: string; name: string; universityId: string }[];
  universityId?: string | null;
  careerId?: string | null;
};

/**
 * Universidad + carrera encadenadas. Si la tuya no está, eliges "no está en la lista" y la escribes:
 * queda como sugerida hasta que un administrador la revise, y ya aparece en tu perfil.
 */
export function CareerPicker({ universities, careers, universityId, careerId }: Props) {
  const [uni, setUni] = useState(universityId ?? "");
  const [career, setCareer] = useState(careerId ?? "");
  const newUni = uni === NEW;
  const options = careers.filter((c) => c.universityId === uni);
  // Con universidad nueva no hay carreras que elegir: la carrera también se escribe
  const newCareer = career === NEW || newUni;

  return (
    <>
      <div>
        <label className="label" htmlFor="universityId">Universidad</label>
        <select
          id="universityId"
          name="universityId"
          value={uni}
          onChange={(e) => { setUni(e.target.value); setCareer(""); }}
          className="input"
        >
          <option value="">—</option>
          {universities.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
          <option value={NEW}>➕ Mi universidad no está en la lista…</option>
        </select>
      </div>

      {newUni && (
        <div className="sm:col-span-2">
          <label className="label" htmlFor="newUniversity">Nombre de tu universidad</label>
          <input id="newUniversity" name="newUniversity" className="input" maxLength={100} required placeholder="Ej.: Universidad Autónoma Gabriel René Moreno" />
        </div>
      )}

      {!newUni && (
        <div>
          <label className="label" htmlFor="careerId">Carrera</label>
          <select id="careerId" name="careerId" value={career} onChange={(e) => setCareer(e.target.value)} className="input" disabled={!uni}>
            <option value="">{uni ? "—" : "Elige primero la universidad"}</option>
            {options.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            {uni && <option value={NEW}>➕ Mi carrera no está en la lista…</option>}
          </select>
        </div>
      )}

      {newCareer && (
        <>
          <div>
            <label className="label" htmlFor="newCareer">Nombre de tu carrera {newUni && <span className="text-ink-3">(opcional)</span>}</label>
            <input id="newCareer" name="newCareer" className="input" maxLength={100} required={!newUni} placeholder="Ej.: Ingeniería Comercial" />
          </div>
          <div>
            <label className="label" htmlFor="newFaculty">Facultad <span className="text-ink-3">(opcional)</span></label>
            <input id="newFaculty" name="newFaculty" className="input" maxLength={100} placeholder="Ej.: Ciencias Económicas" />
          </div>
        </>
      )}

      {(newUni || newCareer) && (
        <p className="text-xs text-ink-2 sm:col-span-2">
          Un administrador revisará lo que escribiste. Mientras tanto ya queda guardado en tu perfil.
        </p>
      )}
    </>
  );
}
