import React, { useEffect, useState } from "react";
import { api, hoyISO } from "../api.js";
import AvisoGrasasTrans from "../components/AvisoGrasasTrans.jsx";

export default function RegistroDiario() {
  const [fecha, setFecha] = useState(hoyISO());
  const [alimentos, setAlimentos] = useState([]);
  const [alimentoId, setAlimentoId] = useState("");
  const [gramos, setGramos] = useState("");
  const [datosDia, setDatosDia] = useState({ registros: [], totales: {} });
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);

  useEffect(() => {
    api
      .listarAlimentos()
      .then(setAlimentos)
      .catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    cargarDia();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fecha]);

  function cargarDia() {
    setCargando(true);
    api
      .obtenerRegistros(fecha)
      .then(setDatosDia)
      .catch((e) => setError(e.message))
      .finally(() => setCargando(false));
  }

  async function agregar(e) {
    e.preventDefault();
    setError("");
    const g = parseFloat(gramos);
    if (!alimentoId || !g || g <= 0) {
      setError("Selecciona un alimento e ingresa gramos válidos.");
      return;
    }
    try {
      await api.agregarRegistro({ alimento_id: Number(alimentoId), gramos: g, fecha });
      setGramos("");
      cargarDia();
    } catch (err) {
      setError(err.message);
    }
  }

  async function eliminar(id) {
    try {
      await api.eliminarRegistro(id);
      cargarDia();
    } catch (err) {
      setError(err.message);
    }
  }

  const { registros, totales } = datosDia;
  const simples = alimentos.filter((a) => !a.es_compuesto);
  const comidas = alimentos.filter((a) => a.es_compuesto);
  const comidaSeleccionada = comidas.find((a) => String(a.id) === alimentoId);
  const resumen = [
    { label: "Calorías", key: "calorias", unit: "kcal" },
    { label: "Proteína", key: "proteina", unit: "g" },
    { label: "Carbohidratos", key: "carbohidratos", unit: "g" },
    { label: "Grasas", key: "grasa_total", unit: "g" },
  ];

  return (
    <section>
      <h2>Registro diario</h2>

      <div className="fila-controles">
        <label>
          Fecha:{" "}
          <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
        </label>
      </div>

      <form className="fila-controles" onSubmit={agregar}>
        <select value={alimentoId} onChange={(e) => setAlimentoId(e.target.value)}>
          <option value="">Selecciona un alimento o comida</option>
          <optgroup label="Alimentos">
            {simples.map((a) => (
              <option key={a.id} value={a.id}>
                {a.nombre}
              </option>
            ))}
          </optgroup>
          {comidas.length > 0 && (
            <optgroup label="Comidas">
              {comidas.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.nombre}
                </option>
              ))}
            </optgroup>
          )}
        </select>
        <input
          type="number"
          min="0"
          step="any"
          placeholder="Gramos"
          value={gramos}
          onChange={(e) => setGramos(e.target.value)}
        />
        {comidaSeleccionada && comidaSeleccionada.peso_total > 0 && (
          <button
            type="button"
            onClick={() => setGramos(String(Math.round(comidaSeleccionada.peso_total * 10) / 10))}
          >
            Receta completa ({Math.round(comidaSeleccionada.peso_total)} g)
          </button>
        )}
        <button type="submit">Agregar</button>
      </form>

      {error && <p className="error">{error}</p>}
      {alimentos.length === 0 && (
        <p className="ayuda">
          Aún no tienes alimentos guardados. Ve a la pestaña "Alimentos" para crear el primero.
        </p>
      )}

      <div className="resumen-dia">
        {resumen.map((r) => (
          <div className="tarjeta-resumen" key={r.key}>
            <span className="tarjeta-valor">{(totales[r.key] || 0).toFixed(1)}</span>
            <span className="tarjeta-label">
              {r.label} ({r.unit})
            </span>
          </div>
        ))}
      </div>
      <AvisoGrasasTrans gramos={totales.grasa_trans} />

      <h3>Alimentos del día {cargando && "(cargando...)"}</h3>
      <table className="tabla">
        <thead>
          <tr>
            <th>Nombre</th>
            <th>Gramos</th>
            <th>Proteína</th>
            <th>Carbs</th>
            <th>Grasas</th>
            <th>Calorías</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {registros.map((r) => (
            <tr key={r.id}>
              <td>{r.nombre}</td>
              <td>{r.gramos}</td>
              <td>{r.proteina.toFixed(1)}</td>
              <td>{r.carbohidratos.toFixed(1)}</td>
              <td>{r.grasa_total.toFixed(1)}</td>
              <td>{r.calorias.toFixed(1)}</td>
              <td>
                <button className="btn-eliminar" onClick={() => eliminar(r.id)}>
                  Eliminar
                </button>
              </td>
            </tr>
          ))}
          {registros.length === 0 && (
            <tr>
              <td colSpan={7} className="ayuda">
                No hay alimentos registrados este día.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </section>
  );
}
