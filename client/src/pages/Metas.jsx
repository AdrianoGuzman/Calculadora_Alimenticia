import React, { useEffect, useState } from "react";
import { api } from "../api.js";
import { GRUPOS, nutrientesPorGrupo } from "../nutrientes.js";

export default function Metas() {
  const [metas, setMetas] = useState({});
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");

  useEffect(() => {
    api
      .obtenerMetas()
      .then(setMetas)
      .catch((e) => setError(e.message));
  }, []);

  function setCampo(key, value) {
    setMetas({ ...metas, [key]: value });
  }

  async function guardar(e) {
    e.preventDefault();
    setError("");
    setMensaje("");
    try {
      const actualizado = await api.actualizarMetas(metas);
      setMetas(actualizado);
      setMensaje("Metas guardadas.");
    } catch (err) {
      setError(err.message);
    }
  }

  async function restaurar() {
    try {
      const actualizado = await api.resetearMetas();
      setMetas(actualizado);
      setMensaje("Metas restauradas a los valores por defecto.");
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section>
      <h2>Metas diarias</h2>
      <p className="ayuda">
        Estas metas se usan en la pestaña "Progreso" para calcular cuánto llevas del día respecto
        a lo que necesitas.
      </p>

      <form onSubmit={guardar}>
        {GRUPOS.map((grupo) => (
          <fieldset key={grupo.id} className="grupo-nutrientes">
            <legend>{grupo.titulo}</legend>
            <div className="grid-nutrientes">
              {nutrientesPorGrupo(grupo.id)
                .filter((n) => n.hasGoal)
                .map((n) => (
                  <div className="campo" key={n.key}>
                    <label htmlFor={`meta-${n.key}`}>
                      {n.label} <span className="unidad">({n.unit})</span>
                    </label>
                    <input
                      id={`meta-${n.key}`}
                      type="number"
                      step="any"
                      min="0"
                      value={metas[n.key] ?? ""}
                      onChange={(e) => setCampo(n.key, e.target.value)}
                    />
                  </div>
                ))}
            </div>
          </fieldset>
        ))}

        {error && <p className="error">{error}</p>}
        {mensaje && <p className="mensaje-ok">{mensaje}</p>}

        <div className="fila-controles">
          <button type="submit">Guardar metas</button>
          <button type="button" onClick={restaurar}>
            Restaurar valores por defecto
          </button>
        </div>
      </form>
    </section>
  );
}
