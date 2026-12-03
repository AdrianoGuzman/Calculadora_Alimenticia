import React, { useEffect, useState } from "react";
import { api } from "../api.js";
import { GRUPOS, nutrientesPorGrupo } from "../nutrientes.js";

// Calorías por gramo (factores de Atwater) para los tres macronutrientes que
// determinan las calorías totales.
const FACTOR_CALORICO = { proteina: 4, carbohidratos: 4, grasa_total: 9 };

// Azúcar y fibra son parte de "Carbohidratos (total)": si cambian, el total
// se ajusta en la misma cantidad (el resto de los carbohidratos, como el
// almidón, se asume constante).
const SUBCOMPONENTES_CARBOHIDRATOS = ["azucar", "fibra"];

// Saturadas, monoinsaturadas, poliinsaturadas y trans son los cuatro tipos
// que componen "Grasas Totales": si cambian, el total se ajusta en la misma
// cantidad. Omega-3/Omega-6 quedan afuera a propósito: ya están contenidos
// dentro de las poliinsaturadas, sumarlos de nuevo sería duplicar esa grasa.
const SUBCOMPONENTES_GRASA_TOTAL = ["grasa_saturada", "grasa_mono", "grasa_poli", "grasa_trans"];

function aNumero(valor) {
  const n = parseFloat(valor);
  return Number.isFinite(n) ? n : 0;
}

function redondear(valor) {
  return Math.round(valor * 10) / 10;
}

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

  function setCampo(key, valorTexto) {
    const anterior = aNumero(metas[key]);
    const nuevo = aNumero(valorTexto);
    const delta = nuevo - anterior;

    const actualizado = { ...metas, [key]: valorTexto };

    if (delta !== 0) {
      // Azúcar/fibra -> empujan el total de carbohidratos.
      if (SUBCOMPONENTES_CARBOHIDRATOS.includes(key)) {
        actualizado.carbohidratos = redondear(aNumero(metas.carbohidratos) + delta);
      }

      // Saturada/mono/poli/trans -> empujan el total de grasas.
      if (SUBCOMPONENTES_GRASA_TOTAL.includes(key)) {
        actualizado.grasa_total = redondear(aNumero(metas.grasa_total) + delta);
      }

      // ¿Qué factor calórico (kcal/g) corresponde al campo editado? Null si el
      // campo no afecta directamente a las calorías (vitaminas, minerales, etc).
      let factorCaloria = null;
      if (key === "proteina") {
        factorCaloria = FACTOR_CALORICO.proteina;
      } else if (key === "grasa_total" || SUBCOMPONENTES_GRASA_TOTAL.includes(key)) {
        factorCaloria = FACTOR_CALORICO.grasa_total;
      } else if (key === "carbohidratos" || SUBCOMPONENTES_CARBOHIDRATOS.includes(key)) {
        factorCaloria = FACTOR_CALORICO.carbohidratos;
      }

      if (factorCaloria !== null) {
        actualizado.calorias = redondear(aNumero(metas.calorias) + delta * factorCaloria);
      }
    }

    setMetas(actualizado);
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
      <p className="ayuda">
        En "Macronutrientes" hay cálculo automático: azúcar y fibra están incluidas dentro de
        "Carbohidratos (total)", y saturadas/monoinsaturadas/poliinsaturadas/trans están incluidas
        dentro de "Grasas Totales" — si cambias cualquiera de esos campos, el total correspondiente
        se ajusta solo. Y como proteína, carbohidratos y grasas totales son los que determinan las
        calorías (4 / 4 / 9 kcal por gramo), las calorías también se recalculan en cadena.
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
