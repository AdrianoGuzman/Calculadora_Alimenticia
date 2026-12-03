import React, { useEffect, useMemo, useState } from "react";
import { api, hoyISO } from "../api.js";
import { GRUPOS, NUTRIENTES, nutrientesPorGrupo } from "../nutrientes.js";
import BarraProgreso from "../components/BarraProgreso.jsx";
import AvisoGrasasTrans from "../components/AvisoGrasasTrans.jsx";

const CLAVE_EXCLUIDOS = "sugerencias.excluidos";
const MAX_ALIMENTOS_POR_MODO = { completar: 5, desde_cero: 8 };

const COLUMNAS = [
  { key: "calorias", label: "Calorías" },
  { key: "proteina", label: "Proteína" },
  { key: "carbohidratos", label: "Carbs" },
  { key: "grasa_total", label: "Grasas" },
];

function leerExcluidos() {
  try {
    return new Set(JSON.parse(localStorage.getItem(CLAVE_EXCLUIDOS) || "[]"));
  } catch {
    return new Set();
  }
}

function guardarExcluidos(excluidos) {
  try {
    localStorage.setItem(CLAVE_EXCLUIDOS, JSON.stringify([...excluidos]));
  } catch {
    // Sin almacenamiento disponible: se pierde solo la preferencia, no pasa nada.
  }
}

function textoPorciones(p) {
  const entero = Math.floor(p);
  const media = p - entero >= 0.5;
  const numero = entero === 0 ? "½" : `${entero}${media ? "½" : ""}`;
  return `${numero} ${p > 1 ? "recetas" : "receta"}`;
}

function fechaLegible(iso) {
  const [a, m, d] = iso.split("-");
  return `${d}-${m}-${a}`;
}

const etiqueta = Object.fromEntries(NUTRIENTES.map((n) => [n.key, n.label]));

export default function Sugerencias() {
  const [modo, setModo] = useState("completar");
  const [fecha, setFecha] = useState(hoyISO());
  const [maxAlimentos, setMaxAlimentos] = useState(MAX_ALIMENTOS_POR_MODO.completar);
  const [maxComidas, setMaxComidas] = useState(3);
  const [maxGramos, setMaxGramos] = useState(200);
  const [maxPorciones, setMaxPorciones] = useState(1.5);
  const [alimentos, setAlimentos] = useState([]);
  const [excluidos, setExcluidos] = useState(leerExcluidos);
  const [resultado, setResultado] = useState(null);
  const [cargando, setCargando] = useState(false);
  const [agregado, setAgregado] = useState(false);
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");

  useEffect(() => {
    api
      .listarAlimentos()
      .then(setAlimentos)
      .catch((e) => setError(e.message));
  }, []);

  const comidas = useMemo(() => alimentos.filter((a) => a.es_compuesto), [alimentos]);
  const simples = useMemo(() => alimentos.filter((a) => !a.es_compuesto), [alimentos]);
  const permitidos = alimentos.filter((a) => !excluidos.has(a.id));

  function cambiarModo(nuevo) {
    setModo(nuevo);
    setMaxAlimentos(MAX_ALIMENTOS_POR_MODO[nuevo]);
    setResultado(null);
  }

  function actualizarExcluidos(nuevos) {
    setExcluidos(nuevos);
    guardarExcluidos(nuevos);
  }

  function alternar(id) {
    const nuevos = new Set(excluidos);
    if (nuevos.has(id)) nuevos.delete(id);
    else nuevos.add(id);
    actualizarExcluidos(nuevos);
  }

  async function calcular() {
    setError("");
    setMensaje("");
    setAgregado(false);
    setCargando(true);
    try {
      const r = await api.sugerir({
        modo,
        fecha,
        alimentos_ids: permitidos.map((a) => a.id),
        max_alimentos: maxAlimentos,
        max_comidas: maxComidas,
        max_gramos: maxGramos,
        max_porciones: maxPorciones,
      });
      setResultado(r);
    } catch (err) {
      setError(err.message);
      setResultado(null);
    } finally {
      setCargando(false);
    }
  }

  async function agregarAlRegistro() {
    setError("");
    try {
      for (const item of resultado.items) {
        await api.agregarRegistro({ alimento_id: item.alimento_id, gramos: item.gramos, fecha: resultado.fecha });
      }
      setAgregado(true);
      setMensaje(`Listo: se agregaron ${resultado.items.length} elementos al registro del ${fechaLegible(resultado.fecha)}.`);
    } catch (err) {
      setError(err.message);
    }
  }

  const totalesSugerencia = resultado
    ? Object.fromEntries(
        COLUMNAS.map((c) => [c.key, resultado.items.reduce((s, it) => s + it.aporte[c.key], 0)])
      )
    : null;
  const tipoDe = resultado ? Object.fromEntries(resultado.considerados.map((c) => [c.key, c.tipo])) : {};

  return (
    <section>
      <h2>Sugerencias</h2>
      <p className="ayuda">
        Busca qué comer para acercarte lo más posible a tus metas. Prefiere tus comidas (en
        porciones de ½ receta) y completa con alimentos individuales (en gramos).
      </p>

      <div className="fila-controles">
        <label>
          <input
            type="radio"
            name="modo"
            checked={modo === "completar"}
            onChange={() => cambiarModo("completar")}
          />{" "}
          Completar el día (según lo que ya registraste)
        </label>
        <label>
          <input
            type="radio"
            name="modo"
            checked={modo === "desde_cero"}
            onChange={() => cambiarModo("desde_cero")}
          />{" "}
          Armar un día desde cero
        </label>
      </div>

      <div className="opciones-sugerencia">
        <div className="campo">
          <label htmlFor="sug-fecha">Fecha</label>
          <input id="sug-fecha" type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
        </div>
        <div className="campo">
          <label htmlFor="sug-max-alimentos">Máx. alimentos individuales</label>
          <input
            id="sug-max-alimentos"
            type="number"
            min="0"
            max="15"
            value={maxAlimentos}
            onChange={(e) => setMaxAlimentos(e.target.value)}
          />
        </div>
        <div className="campo">
          <label htmlFor="sug-max-comidas">Máx. comidas distintas</label>
          <input
            id="sug-max-comidas"
            type="number"
            min="0"
            max="6"
            value={maxComidas}
            onChange={(e) => setMaxComidas(e.target.value)}
          />
        </div>
        <div className="campo">
          <label htmlFor="sug-max-gramos">Máx. gramos por alimento</label>
          <input
            id="sug-max-gramos"
            type="number"
            min="25"
            step="25"
            value={maxGramos}
            onChange={(e) => setMaxGramos(e.target.value)}
          />
        </div>
        <div className="campo">
          <label htmlFor="sug-max-porciones">Máx. porciones por comida</label>
          <input
            id="sug-max-porciones"
            type="number"
            min="0.5"
            step="0.5"
            value={maxPorciones}
            onChange={(e) => setMaxPorciones(e.target.value)}
          />
        </div>
      </div>
      <p className="ayuda">
        Los alimentos con más de 400 kcal por 100 g (frutos secos, semillas) se limitan a 50 g, y
        los de más de 250 kcal (pan, queso, avena) a 100 g.
      </p>

      <details className="permitidos">
        <summary>
          Qué se puede usar ({permitidos.length} de {alimentos.length})
        </summary>
        <div className="fila-controles" style={{ marginTop: 10 }}>
          <button type="button" onClick={() => actualizarExcluidos(new Set())}>
            Usar todos
          </button>
          <button type="button" onClick={() => actualizarExcluidos(new Set(alimentos.map((a) => a.id)))}>
            Ninguno
          </button>
        </div>
        {comidas.length > 0 && (
          <>
            <strong>Comidas</strong>
            <div className="lista-checks">
              {comidas.map((a) => (
                <label key={a.id}>
                  <input type="checkbox" checked={!excluidos.has(a.id)} onChange={() => alternar(a.id)} />
                  {a.nombre}
                </label>
              ))}
            </div>
          </>
        )}
        <strong>Alimentos</strong>
        <div className="lista-checks">
          {simples.map((a) => (
            <label key={a.id}>
              <input type="checkbox" checked={!excluidos.has(a.id)} onChange={() => alternar(a.id)} />
              {a.nombre}
            </label>
          ))}
        </div>
        <p className="ayuda">Tu selección se recuerda en este navegador.</p>
      </details>

      <div className="fila-controles">
        <button onClick={calcular} disabled={cargando}>
          {cargando ? "Calculando..." : "Calcular sugerencia"}
        </button>
      </div>

      {error && <p className="error">{error}</p>}
      {mensaje && <p className="mensaje-ok">{mensaje}</p>}

      {resultado && (
        <>
          <h3>Sugerencia</h3>
          <p className="ayuda">
            Calculado en {resultado.calculo.milisegundos} ms con {resultado.calculo.variables} alimentos y
            comidas y {resultado.calculo.nutrientes} nutrientes.
            {resultado.modo === "completar" &&
              ` Ya registrado el ${fechaLegible(resultado.fecha)}: ${resultado.base.calorias.toFixed(0)} kcal.`}
          </p>

          {resultado.items.length === 0 ? (
            <p>
              No hay nada que agregar: con lo permitido no se encontró una combinación que te acerque
              más a tus metas.
            </p>
          ) : (
            <>
              <table className="tabla">
                <thead>
                  <tr>
                    <th>Qué</th>
                    <th>Cantidad</th>
                    {COLUMNAS.map((c) => (
                      <th key={c.key}>{c.label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {resultado.items.map((it) => (
                    <tr key={it.alimento_id}>
                      <td>{it.nombre}</td>
                      <td>
                        {it.es_compuesto
                          ? `${textoPorciones(it.porciones)} (${it.gramos.toFixed(0)} g)`
                          : `${it.gramos.toFixed(0)} g`}
                      </td>
                      {COLUMNAS.map((c) => (
                        <td key={c.key}>{it.aporte[c.key].toFixed(1)}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td colSpan={2}>Total sugerido</td>
                    {COLUMNAS.map((c) => (
                      <td key={c.key}>{totalesSugerencia[c.key].toFixed(1)}</td>
                    ))}
                  </tr>
                </tfoot>
              </table>
              <div className="fila-controles">
                <button onClick={agregarAlRegistro} disabled={agregado}>
                  {agregado ? "Agregado" : `Agregar todo al registro del ${fechaLegible(resultado.fecha)}`}
                </button>
              </div>
            </>
          )}

          <h3>Cómo quedaría el día</h3>
          {GRUPOS.map((grupo) => (
            <div className="bloque-progreso" key={grupo.id}>
              <h4>{grupo.titulo}</h4>
              {nutrientesPorGrupo(grupo.id)
                .filter((n) => tipoDe[n.key])
                .map((n) => (
                  <BarraProgreso
                    key={n.key}
                    label={n.label}
                    unit={n.unit}
                    actual={resultado.totales[n.key] || 0}
                    meta={resultado.metas[n.key]}
                    tipo={tipoDe[n.key]}
                  />
                ))}
              {grupo.id === "macro" && (
                <AvisoGrasasTrans gramos={resultado.totales.grasa_trans} texto="del día con la sugerencia" />
              )}
            </div>
          ))}
          <p className="ayuda">
            No se consideran:{" "}
            {resultado.ignorados.map((i) => `${etiqueta[i.key] || i.key} (${i.motivo})`).join("; ")}.
          </p>
        </>
      )}
    </section>
  );
}
