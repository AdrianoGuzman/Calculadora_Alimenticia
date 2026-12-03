import React, { useEffect, useState } from "react";
import { api, hoyISO } from "../api.js";
import { GRUPOS, nutrientesPorGrupo } from "../nutrientes.js";
import BarraProgreso from "../components/BarraProgreso.jsx";
import AvisoGrasasTrans from "../components/AvisoGrasasTrans.jsx";

export default function Progreso() {
  const [fecha, setFecha] = useState(hoyISO());
  const [totales, setTotales] = useState({});
  const [metas, setMetas] = useState({});
  const [error, setError] = useState("");

  useEffect(() => {
    cargar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fecha]);

  function cargar() {
    Promise.all([api.obtenerRegistros(fecha), api.obtenerMetas()])
      .then(([datosDia, metasActuales]) => {
        setTotales(datosDia.totales);
        setMetas(metasActuales);
      })
      .catch((e) => setError(e.message));
  }

  return (
    <section>
      <h2>Progreso del día</h2>

      <div className="fila-controles">
        <label>
          Fecha:{" "}
          <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
        </label>
      </div>

      {error && <p className="error">{error}</p>}

      {GRUPOS.map((grupo) => (
        <div className="bloque-progreso" key={grupo.id}>
          <h3>{grupo.titulo}</h3>
          {nutrientesPorGrupo(grupo.id)
            // Las grasas trans no son una meta: van como aviso aparte.
            .filter((n) => n.hasGoal && n.key !== "grasa_trans")
            .map((n) => (
              <BarraProgreso
                key={n.key}
                label={n.label}
                unit={n.unit}
                actual={totales[n.key] || 0}
                meta={metas[n.key]}
              />
            ))}
          {grupo.id === "macro" && <AvisoGrasasTrans gramos={totales.grasa_trans} />}
        </div>
      ))}

      <p className="ayuda">
        Las metas se pueden editar en la pestaña "Metas". El progreso se calcula sumando los
        alimentos registrados en el día seleccionado.
      </p>
    </section>
  );
}
