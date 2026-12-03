import React from "react";

// Leyenda sobre las grasas trans: no son una meta que alcanzar, sino algo que
// conviene evitar, así que en vez de una barra de progreso se muestra esto.
export default function AvisoGrasasTrans({ gramos, texto = "del día" }) {
  const cantidad = Math.round((gramos || 0) * 10) / 10;
  return (
    <div className={cantidad > 0 ? "aviso aviso-atencion" : "aviso"}>
      <strong>
        Grasas trans {texto}: {cantidad.toFixed(1)} g.
      </strong>{" "}
      Conviene evitarlas lo más posible: no tienen una cantidad recomendada y aumentan el riesgo
      cardiovascular. Las carnes y los lácteos traen pequeñas cantidades naturales; las que más
      conviene evitar son las de productos industriales, como frituras, galletas y margarinas.
    </div>
  );
}
