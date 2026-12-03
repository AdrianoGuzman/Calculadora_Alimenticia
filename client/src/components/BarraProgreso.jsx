import React from "react";

const ROJO = "#e05252";
const AMARILLO = "#e0b52e";
const VERDE = "#3fa34d";

// tipo "min": hay que llegar a la meta (lo normal).
// tipo "max": la meta es un tope; pasarse es lo malo (sodio, azúcar...).
// tipo "rango": lo ideal es quedar cerca de la meta (calorías).
function colorPorPorcentaje(pct, tipo) {
  if (tipo === "max") {
    if (pct <= 100) return VERDE;
    if (pct <= 110) return AMARILLO;
    return ROJO;
  }
  if (tipo === "rango") {
    const distancia = Math.abs(pct - 100);
    if (distancia <= 10) return VERDE;
    if (distancia <= 25) return AMARILLO;
    return ROJO;
  }
  if (pct < 50) return ROJO;
  if (pct < 100) return AMARILLO;
  return VERDE;
}

export default function BarraProgreso({ label, unit, actual, meta, tipo = "min" }) {
  const tieneMetaValida = meta && meta > 0;
  const pct = tieneMetaValida ? (actual / meta) * 100 : 0;
  const anchoVisual = Math.min(pct, 100);

  return (
    <div className="barra-progreso">
      <div className="barra-progreso-encabezado">
        <span className="barra-progreso-label">
          {label}
          {tipo === "max" && <span className="unidad"> (máximo)</span>}
        </span>
        <span className="barra-progreso-valores">
          {actual.toFixed(1)} / {tieneMetaValida ? meta : "—"} {unit}
          {tieneMetaValida && <strong> ({pct.toFixed(0)}%)</strong>}
        </span>
      </div>
      <div className="barra-fondo">
        <div
          className="barra-relleno"
          style={{
            width: `${tieneMetaValida ? anchoVisual : 0}%`,
            backgroundColor: colorPorPorcentaje(pct, tipo),
          }}
        />
      </div>
    </div>
  );
}
