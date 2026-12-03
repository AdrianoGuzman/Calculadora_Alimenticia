import React from "react";
import { GRUPOS, nutrientesPorGrupo } from "../nutrientes.js";

// Formulario reutilizable de "valores por cada 100g" para un alimento.
// valores: objeto { nombre, [nutriente]: number, ... }
export default function FormularioNutrientes({ valores, onChange }) {
  function setCampo(key, value) {
    onChange({ ...valores, [key]: value });
  }

  return (
    <div className="form-nutrientes">
      <div className="campo campo-nombre">
        <label htmlFor="campo-nombre-alimento">Nombre del alimento</label>
        <input
          id="campo-nombre-alimento"
          type="text"
          value={valores.nombre || ""}
          onChange={(e) => setCampo("nombre", e.target.value)}
          placeholder="Ej: Pechuga de pollo"
        />
      </div>
      <p className="ayuda">Todos los valores son por cada 100 g del alimento.</p>

      {GRUPOS.map((grupo) => (
        <fieldset key={grupo.id} className="grupo-nutrientes">
          <legend>{grupo.titulo}</legend>
          <div className="grid-nutrientes">
            {nutrientesPorGrupo(grupo.id).map((n) => (
              <div className="campo" key={n.key}>
                <label htmlFor={`campo-${n.key}`}>
                  {n.label} <span className="unidad">({n.unit})</span>
                </label>
                <input
                  id={`campo-${n.key}`}
                  type="number"
                  step="any"
                  min="0"
                  value={valores[n.key] ?? ""}
                  onChange={(e) => setCampo(n.key, e.target.value)}
                  placeholder="0"
                />
              </div>
            ))}
          </div>
        </fieldset>
      ))}
    </div>
  );
}
