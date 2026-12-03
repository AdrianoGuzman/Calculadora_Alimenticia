import React from "react";

function colorPorPorcentaje(pct) {
  if (pct < 50) return "#e05252"; // rojo
  if (pct < 100) return "#e0b52e"; // amarillo
  return "#3fa34d"; // verde
}

export default function BarraProgreso({ label, unit, actual, meta }) {
  const tieneMetaValida = meta && meta > 0;
  const pct = tieneMetaValida ? (actual / meta) * 100 : 0;
  const anchoVisual = Math.min(pct, 100);

  return (
    <div className="barra-progreso">
      <div className="barra-progreso-encabezado">
        <span className="barra-progreso-label">{label}</span>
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
            backgroundColor: colorPorPorcentaje(pct),
          }}
        />
      </div>
    </div>
  );
}
