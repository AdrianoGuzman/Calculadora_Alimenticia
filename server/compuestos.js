// Cálculo de los valores nutricionales de las comidas (alimentos compuestos).
//
// Una comida se guarda como una fila más de "alimentos" (es_compuesto = 1), con
// sus valores expresados por cada 100 g igual que cualquier otro alimento. Así
// el registro diario y el progreso funcionan sin cambios. Esos valores se
// obtienen sumando los nutrientes de cada ingrediente según sus gramos y
// dividiendo por el peso total de la receta.

const db = require("./db");
const { NUTRIENTE_KEYS } = require("./nutrientes");

const actualizarValores = db.prepare(
  `UPDATE alimentos SET ${NUTRIENTE_KEYS.map((k) => `${k} = @${k}`).join(", ")}, peso_total = @peso_total
   WHERE id = @id`
);

const leerIngredientes = db.prepare(
  `SELECT i.gramos, ${NUTRIENTE_KEYS.map((k) => `a.${k}`).join(", ")}
   FROM ingredientes i
   JOIN alimentos a ON a.id = i.alimento_id
   WHERE i.compuesto_id = ?`
);

function recalcularCompuesto(compuestoId) {
  const ingredientes = leerIngredientes.all(compuestoId);

  const totales = {};
  for (const key of NUTRIENTE_KEYS) totales[key] = 0;
  let pesoTotal = 0;

  for (const ing of ingredientes) {
    pesoTotal += ing.gramos;
    for (const key of NUTRIENTE_KEYS) {
      totales[key] += (ing[key] * ing.gramos) / 100;
    }
  }

  const por100g = { id: compuestoId, peso_total: pesoTotal };
  for (const key of NUTRIENTE_KEYS) {
    por100g[key] = pesoTotal > 0 ? (totales[key] / pesoTotal) * 100 : 0;
  }

  actualizarValores.run(por100g);
}

// Cuando se edita un alimento simple, las comidas que lo usan deben recalcularse.
function recalcularCompuestosQueUsan(alimentoId) {
  const filas = db
    .prepare("SELECT DISTINCT compuesto_id FROM ingredientes WHERE alimento_id = ?")
    .all(alimentoId);
  for (const fila of filas) recalcularCompuesto(fila.compuesto_id);
}

// Nombres de las comidas que usan un alimento (para avisar antes de borrarlo).
function comidasQueUsan(alimentoId) {
  return db
    .prepare(
      `SELECT DISTINCT a.nombre FROM ingredientes i
       JOIN alimentos a ON a.id = i.compuesto_id
       WHERE i.alimento_id = ? ORDER BY a.nombre COLLATE NOCASE`
    )
    .all(alimentoId)
    .map((f) => f.nombre);
}

module.exports = { recalcularCompuesto, recalcularCompuestosQueUsan, comidasQueUsan };
