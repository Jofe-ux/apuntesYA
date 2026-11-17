"use client";

import { useState } from "react";
import type { CatalogTree } from "@/lib/queries";

const NEW = "__new__";

type Defaults = { universityId?: string; facultyId?: string; careerId?: string; subjectId?: string };

/**
 * Selectores en cascada Universidad > Facultad > Carrera > Materia.
 * - Modo filtro (allowNew=false): la primera opción es "Todas" (valor vacío).
 * - Modo subida (allowNew=true): permite sugerir una entrada nueva si no existe;
 *   el admin la aprueba al aprobar el apunte.
 */
export function CascadeSelect({
  tree,
  allowNew = false,
  defaults = {},
  required = false,
  stacked = false,
  autoSubmit = false,
}: {
  tree: CatalogTree;
  allowNew?: boolean;
  defaults?: Defaults;
  required?: boolean;
  stacked?: boolean;
  autoSubmit?: boolean;
}) {
  const [u, setU] = useState(defaults.universityId ?? "");
  const [f, setF] = useState(defaults.facultyId ?? "");
  const [c, setC] = useState(defaults.careerId ?? "");
  const [s, setS] = useState(defaults.subjectId ?? "");

  const uni = tree.find((x) => x.id === u);
  const fac = uni?.faculties.find((x) => x.id === f);
  const car = fac?.careers.find((x) => x.id === c);

  const uNew = u === NEW;
  const fNew = uNew || f === NEW;
  const cNew = fNew || c === NEW;
  const sNew = cNew || s === NEW;

  const placeholder = allowNew ? "Selecciona…" : "Todas";

  return (
    <div
      className={`grid gap-3 ${stacked ? "" : "sm:grid-cols-2"}`}
      onChange={
        autoSubmit
          ? (e) => {
              // Enviamos el filtro apenas se elige una opción (tras el re-render de la cascada)
              const form = (e.target as HTMLElement).closest("form");
              setTimeout(() => form?.requestSubmit(), 0);
            }
          : undefined
      }
    >
      <Level
        label="Universidad" name="universityId" value={u} required={required}
        onChange={(v) => { setU(v); setF(""); setC(""); setS(""); }}
        options={tree} placeholder={placeholder} allowNew={allowNew}
        isNew={uNew} newName="newUniversity" newPlaceholder="Nombre de tu universidad"
      />
      <Level
        label="Facultad" name="facultyId" value={uNew ? NEW : f} required={required}
        onChange={(v) => { setF(v); setC(""); setS(""); }}
        options={uni?.faculties ?? []} placeholder={placeholder} allowNew={allowNew}
        disabled={!u} forcedNew={uNew}
        isNew={fNew} newName="newFaculty" newPlaceholder="Nombre de la facultad"
      />
      <Level
        label="Carrera" name="careerId" value={fNew ? NEW : c} required={required}
        onChange={(v) => { setC(v); setS(""); }}
        options={fac?.careers ?? []} placeholder={placeholder} allowNew={allowNew}
        disabled={!f} forcedNew={fNew}
        isNew={cNew} newName="newCareer" newPlaceholder="Nombre de la carrera"
      />
      <Level
        label="Materia" name="subjectId" value={cNew ? NEW : s} required={required}
        onChange={setS}
        options={car?.subjects ?? []} placeholder={placeholder} allowNew={allowNew}
        disabled={!c} forcedNew={cNew}
        isNew={sNew} newName="newSubject" newPlaceholder="Nombre de la materia"
      />
    </div>
  );
}

function Level({
  label, name, value, onChange, options, placeholder, allowNew, disabled, forcedNew, isNew, newName, newPlaceholder, required,
}: {
  label: string;
  name: string;
  value: string;
  onChange: (v: string) => void;
  options: { id: string; name: string }[];
  placeholder: string;
  allowNew: boolean;
  disabled?: boolean;
  forcedNew?: boolean;
  isNew: boolean;
  newName: string;
  newPlaceholder: string;
  required: boolean;
}) {
  return (
    <div>
      <label className="label">{label}</label>
      {forcedNew ? (
        // El nivel superior es nuevo: este también lo será
        <input type="hidden" name={name} value={NEW} />
      ) : (
        <select
          name={name}
          className="input"
          value={value}
          disabled={disabled}
          required={required}
          onChange={(e) => onChange(e.target.value)}
        >
          <option value="">{placeholder}</option>
          {options.map((o) => (
            <option key={o.id} value={o.id}>{o.name}</option>
          ))}
          {allowNew && <option value={NEW}>➕ No está en la lista…</option>}
        </select>
      )}
      {isNew && (
        <input name={newName} className="input mt-2" placeholder={newPlaceholder} required maxLength={100} />
      )}
    </div>
  );
}
