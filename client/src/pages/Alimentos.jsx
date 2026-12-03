import React, { useEffect, useState } from "react";
import { api } from "../api.js";
import { NUTRIENTES } from "../nutrientes.js";
import FormularioNutrientes from "../components/FormularioNutrientes.jsx";

const VALORES_VACIOS = { nombre: "" };

export default function Alimentos() {
  const [alimentos, setAlimentos] = useState([]);
  const [busqueda, setBusqueda] = useState("");
  const [mostrarForm, setMostrarForm] = useState(false);
  const [editandoId, setEditandoId] = useState(null);
  const [valores, setValores] = useState(VALORES_VACIOS);
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");

  useEffect(() => {
    buscar();
  }, []);

  function buscar(q = busqueda) {
    api
      .listarAlimentos(q)
      // Las comidas (alimentos compuestos) se manejan en su propia pestaña.
      .then((lista) => setAlimentos(lista.filter((a) => !a.es_compuesto)))
      .catch((e) => setError(e.message));
  }

  function nuevoAlimento() {
    setValores(VALORES_VACIOS);
    setEditandoId(null);
    setMostrarForm(true);
    setMensaje("");
    setError("");
  }

  function editarAlimento(alimento) {
    setValores(alimento);
    setEditandoId(alimento.id);
    setMostrarForm(true);
    setMensaje("");
    setError("");
  }

  async function guardar(e) {
    e.preventDefault();
    setError("");
    if (!valores.nombre || !valores.nombre.trim()) {
      setError("El nombre es obligatorio.");
      return;
    }
    try {
      if (editandoId) {
        await api.actualizarAlimento(editandoId, valores);
        setMensaje("Alimento actualizado.");
      } else {
        await api.crearAlimento(valores);
        setMensaje("Alimento agregado.");
      }
      setMostrarForm(false);
      buscar();
    } catch (err) {
      setError(err.message);
    }
  }

  async function eliminar(id) {
    try {
      await api.eliminarAlimento(id);
      buscar();
    } catch (err) {
      setError(err.message);
    }
  }

  const columnasResumen = [
    { key: "proteina", label: "Proteína" },
    { key: "carbohidratos", label: "Carbs" },
    { key: "grasa_total", label: "Grasas" },
    { key: "calorias", label: "Calorías" },
  ];

  return (
    <section>
      <h2>Alimentos</h2>

      {!mostrarForm && (
        <>
          <div className="fila-controles">
            <input
              type="text"
              placeholder="Buscar alimento..."
              value={busqueda}
              onChange={(e) => {
                setBusqueda(e.target.value);
                buscar(e.target.value);
              }}
            />
            <button onClick={nuevoAlimento}>+ Nuevo alimento</button>
          </div>

          {error && <p className="error">{error}</p>}
          {mensaje && <p className="mensaje-ok">{mensaje}</p>}

          <table className="tabla">
            <thead>
              <tr>
                <th>Nombre</th>
                {columnasResumen.map((c) => (
                  <th key={c.key}>{c.label}</th>
                ))}
                <th></th>
              </tr>
            </thead>
            <tbody>
              {alimentos.map((a) => (
                <tr key={a.id}>
                  <td>{a.nombre}</td>
                  {columnasResumen.map((c) => (
                    <td key={c.key}>{Number(a[c.key]).toFixed(1)}</td>
                  ))}
                  <td className="acciones">
                    <button onClick={() => editarAlimento(a)}>Editar</button>
                    <button className="btn-eliminar" onClick={() => eliminar(a.id)}>
                      Eliminar
                    </button>
                  </td>
                </tr>
              ))}
              {alimentos.length === 0 && (
                <tr>
                  <td colSpan={columnasResumen.length + 2} className="ayuda">
                    No se encontraron alimentos.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
          <p className="ayuda">
            Los valores mostrados y guardados son por cada 100&nbsp;g del alimento (
            {NUTRIENTES.length} nutrientes registrados por alimento).
          </p>
        </>
      )}

      {mostrarForm && (
        <form onSubmit={guardar}>
          <h3>{editandoId ? "Editar alimento" : "Nuevo alimento"}</h3>
          <FormularioNutrientes valores={valores} onChange={setValores} />
          {error && <p className="error">{error}</p>}
          <div className="fila-controles">
            <button type="submit">Guardar</button>
            <button type="button" onClick={() => setMostrarForm(false)}>
              Cancelar
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
