import React, { useEffect, useMemo, useState } from "react";
import { api } from "../api.js";

// Macros que se muestran en los resúmenes de cada comida.
const RESUMEN = [
  { key: "calorias", label: "Calorías", unit: "kcal" },
  { key: "proteina", label: "Proteína", unit: "g" },
  { key: "carbohidratos", label: "Carbohidratos", unit: "g" },
  { key: "grasa_total", label: "Grasas", unit: "g" },
];

const FILA_VACIA = { alimento_id: "", gramos: "" };

function aNumero(valor) {
  const n = parseFloat(valor);
  return Number.isFinite(n) ? n : 0;
}

// Suma los nutrientes de los ingredientes según sus gramos (receta completa).
function calcularTotales(ingredientes, alimentosPorId) {
  const totales = { peso: 0 };
  for (const r of RESUMEN) totales[r.key] = 0;

  for (const ing of ingredientes) {
    const alimento = alimentosPorId[ing.alimento_id];
    const gramos = aNumero(ing.gramos);
    if (!alimento || gramos <= 0) continue;
    totales.peso += gramos;
    for (const r of RESUMEN) totales[r.key] += (aNumero(alimento[r.key]) * gramos) / 100;
  }
  return totales;
}

export default function Comidas() {
  const [comidas, setComidas] = useState([]);
  const [alimentos, setAlimentos] = useState([]);
  const [editor, setEditor] = useState(null); // null = viendo la lista
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");

  const alimentosPorId = useMemo(() => {
    const mapa = {};
    for (const a of alimentos) mapa[a.id] = a;
    return mapa;
  }, [alimentos]);

  useEffect(() => {
    cargar();
  }, []);

  function cargar() {
    Promise.all([api.listarComidas(), api.listarAlimentos()])
      .then(([listaComidas, listaAlimentos]) => {
        setComidas(listaComidas);
        // Solo los alimentos simples pueden ser ingredientes.
        setAlimentos(listaAlimentos.filter((a) => !a.es_compuesto));
      })
      .catch((e) => setError(e.message));
  }

  function nuevaComida() {
    setEditor({ id: null, nombre: "", ingredientes: [{ ...FILA_VACIA }] });
    setError("");
    setMensaje("");
  }

  async function editarComida(id) {
    setError("");
    setMensaje("");
    try {
      const comida = await api.obtenerComida(id);
      setEditor({
        id: comida.id,
        nombre: comida.nombre,
        ingredientes: comida.ingredientes.map((i) => ({
          alimento_id: String(i.alimento_id),
          gramos: String(i.gramos),
        })),
      });
    } catch (err) {
      setError(err.message);
    }
  }

  function cambiarIngrediente(indice, campo, valor) {
    const ingredientes = editor.ingredientes.map((ing, i) =>
      i === indice ? { ...ing, [campo]: valor } : ing
    );
    setEditor({ ...editor, ingredientes });
  }

  function agregarFila() {
    setEditor({ ...editor, ingredientes: [...editor.ingredientes, { ...FILA_VACIA }] });
  }

  function quitarFila(indice) {
    const ingredientes = editor.ingredientes.filter((_, i) => i !== indice);
    setEditor({ ...editor, ingredientes: ingredientes.length ? ingredientes : [{ ...FILA_VACIA }] });
  }

  async function guardar(e) {
    e.preventDefault();
    setError("");

    const nombre = editor.nombre.trim();
    if (!nombre) return setError("Ponle un nombre a la comida.");

    // Las filas totalmente vacías se ignoran; las incompletas son un error.
    const filas = editor.ingredientes.filter((i) => i.alimento_id !== "" || i.gramos !== "");
    if (filas.some((i) => i.alimento_id === "" || aNumero(i.gramos) <= 0)) {
      return setError("Cada ingrediente necesita un alimento y gramos mayores a 0.");
    }
    if (filas.length === 0) return setError("Agrega al menos un ingrediente.");

    const datos = {
      nombre,
      ingredientes: filas.map((i) => ({ alimento_id: Number(i.alimento_id), gramos: aNumero(i.gramos) })),
    };

    try {
      if (editor.id) {
        await api.actualizarComida(editor.id, datos);
        setMensaje("Comida actualizada.");
      } else {
        await api.crearComida(datos);
        setMensaje("Comida creada. Ya puedes usarla en el Registro diario.");
      }
      setEditor(null);
      cargar();
    } catch (err) {
      setError(err.message);
    }
  }

  async function eliminar(comida) {
    setError("");
    setMensaje("");
    try {
      await api.eliminarAlimento(comida.id);
      setMensaje(`"${comida.nombre}" eliminada.`);
      cargar();
    } catch (err) {
      setError(err.message);
    }
  }

  // ---------- Editor de una comida ----------
  if (editor) {
    const totales = calcularTotales(editor.ingredientes, alimentosPorId);

    return (
      <section>
        <h2>{editor.id ? "Editar comida" : "Nueva comida"}</h2>
        <form onSubmit={guardar}>
          <div className="campo campo-nombre">
            <label htmlFor="nombre-comida">Nombre de la comida</label>
            <input
              id="nombre-comida"
              type="text"
              value={editor.nombre}
              onChange={(e) => setEditor({ ...editor, nombre: e.target.value })}
              placeholder="Ej: Almuerzo pollo con arroz"
            />
          </div>

          <h3>Ingredientes</h3>
          <table className="tabla">
            <thead>
              <tr>
                <th>Alimento</th>
                <th>Gramos</th>
                <th>Calorías</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {editor.ingredientes.map((ing, i) => {
                const alimento = alimentosPorId[ing.alimento_id];
                const kcal = alimento ? (aNumero(alimento.calorias) * aNumero(ing.gramos)) / 100 : 0;
                return (
                  <tr key={i}>
                    <td>
                      <select
                        value={ing.alimento_id}
                        onChange={(e) => cambiarIngrediente(i, "alimento_id", e.target.value)}
                      >
                        <option value="">Selecciona un alimento</option>
                        {alimentos.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.nombre}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <input
                        type="number"
                        min="0"
                        step="any"
                        placeholder="Gramos"
                        value={ing.gramos}
                        onChange={(e) => cambiarIngrediente(i, "gramos", e.target.value)}
                      />
                    </td>
                    <td>{kcal.toFixed(1)}</td>
                    <td>
                      <button type="button" className="btn-eliminar" onClick={() => quitarFila(i)}>
                        Quitar
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div className="fila-controles">
            <button type="button" onClick={agregarFila}>
              + Agregar ingrediente
            </button>
          </div>

          <h3>Total de la receta completa</h3>
          <div className="resumen-dia">
            <div className="tarjeta-resumen">
              <span className="tarjeta-valor">{totales.peso.toFixed(0)}</span>
              <span className="tarjeta-label">Peso total (g)</span>
            </div>
            {RESUMEN.map((r) => (
              <div className="tarjeta-resumen" key={r.key}>
                <span className="tarjeta-valor">{totales[r.key].toFixed(1)}</span>
                <span className="tarjeta-label">
                  {r.label} ({r.unit})
                </span>
              </div>
            ))}
          </div>
          <p className="ayuda">
            Las vitaminas y minerales también se calculan y se guardan con la comida; aquí solo se
            muestra el resumen de macros.
          </p>

          {error && <p className="error">{error}</p>}
          <div className="fila-controles">
            <button type="submit">Guardar comida</button>
            <button type="button" onClick={() => setEditor(null)}>
              Cancelar
            </button>
          </div>
        </form>
      </section>
    );
  }

  // ---------- Lista de comidas ----------
  return (
    <section>
      <h2>Comidas</h2>
      <p className="ayuda">
        Una comida es un alimento compuesto: la armas con varios alimentos y sus gramos, y la app
        calcula todos sus nutrientes. Después aparece en el Registro diario como cualquier
        alimento. Si cambias los datos de un ingrediente, las comidas que lo usan se actualizan
        solas.
      </p>

      <div className="fila-controles">
        <button onClick={nuevaComida}>+ Nueva comida</button>
      </div>

      {error && <p className="error">{error}</p>}
      {mensaje && <p className="mensaje-ok">{mensaje}</p>}

      <table className="tabla">
        <thead>
          <tr>
            <th>Nombre</th>
            <th>Peso total (g)</th>
            {RESUMEN.map((r) => (
              <th key={r.key}>{r.label}</th>
            ))}
            <th></th>
          </tr>
        </thead>
        <tbody>
          {comidas.map((c) => {
            const factor = aNumero(c.peso_total) / 100;
            return (
              <tr key={c.id}>
                <td>{c.nombre}</td>
                <td>{aNumero(c.peso_total).toFixed(0)}</td>
                {RESUMEN.map((r) => (
                  <td key={r.key}>{(aNumero(c[r.key]) * factor).toFixed(1)}</td>
                ))}
                <td className="acciones">
                  <button onClick={() => editarComida(c.id)}>Editar</button>
                  <button className="btn-eliminar" onClick={() => eliminar(c)}>
                    Eliminar
                  </button>
                </td>
              </tr>
            );
          })}
          {comidas.length === 0 && (
            <tr>
              <td colSpan={RESUMEN.length + 3} className="ayuda">
                Aún no tienes comidas. Crea la primera con "+ Nueva comida".
              </td>
            </tr>
          )}
        </tbody>
      </table>
      <p className="ayuda">Los valores de la tabla son para la receta completa.</p>
    </section>
  );
}
