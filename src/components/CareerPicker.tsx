"use client";

import { useState } from "react";

type Props = {
  universities: { id: string; name: string }[];
  careers: { id: string; name: string; universityId: string }[];
  universityId?: string | null;
  careerId?: string | null;
};

/** Universidad + carrera encadenadas: la carrera solo ofrece las de la universidad elegida. */
export function CareerPicker({ universities, careers, universityId, careerId }: Props) {
  const [uni, setUni] = useState(universityId ?? "");
  const [career, setCareer] = useState(careerId ?? "");
  const options = careers.filter((c) => c.universityId === uni);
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
        </select>
      </div>
      <div>
        <label className="label" htmlFor="careerId">Carrera</label>
        <select id="careerId" name="careerId" value={career} onChange={(e) => setCareer(e.target.value)} className="input" disabled={!uni}>
          <option value="">{uni ? "—" : "Elige primero la universidad"}</option>
          {options.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>
    </>
  );
}
