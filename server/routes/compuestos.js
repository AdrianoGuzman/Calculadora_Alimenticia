const express = require("express");
const db = require("../db");
const { recalcularCompuesto } = require("../compuestos");

const router = express.Router();

// Valida el cuerpo { nombre, ingredientes: [{ alimento_id, gramos }] }.
// Devuelve { error } o { nombre, ingredientes } limpios.
function validar(body) {
  const nombre = (body.nombre || "").trim();
  if (!nombre) return { error: "El nombre es obligatorio" };

  const lista = Array.isArray(body.ingredientes) ? body.ingredientes : [];
  if (lista.length === 0) return { error: "Agrega al menos un ingrediente" };

  const buscar = db.prepare("SELECT id, nombre, es_compuesto FROM alimentos WHERE id = ?");
  const ingredientes = [];
  for (const item of lista) {
    const alimentoId = Number(item.alimento_id);
    const gramos = parseFloat(item.gramos);
    if (!alimentoId || !Number.isFinite(gramos) || gramos <= 0) {
      return { error: "Cada ingrediente necesita un alimento y gramos mayores a 0" };
    }
    const alimento = buscar.get(alimentoId);
    if (!alimento) return { error: `El alimento con id ${alimentoId} no existe` };
    if (alimento.es_compuesto) {
      return { error: `"${alimento.nombre}" es una comida; solo se pueden usar alimentos simples como ingredientes` };
    }
    ingredientes.push({ alimento_id: alimentoId, gramos });
  }

  return { nombre, ingredientes };
}

function guardarIngredientes(compuestoId, ingredientes) {
  const insertar = db.prepare(
    "INSERT INTO ingredientes (compuesto_id, alimento_id, gramos) VALUES (?, ?, ?)"
  );
  for (const ing of ingredientes) insertar.run(compuestoId, ing.alimento_id, ing.gramos);
}

function enTransaccion(fn) {
  db.exec("BEGIN");
  try {
    const resultado = fn();
    db.exec("COMMIT");
    return resultado;
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

// GET /api/compuestos -> lista de comidas
router.get("/", (req, res) => {
  const filas = db
    .prepare("SELECT * FROM alimentos WHERE es_compuesto = 1 ORDER BY nombre COLLATE NOCASE")
    .all();
  res.json(filas);
});

// GET /api/compuestos/:id -> una comida con sus ingredientes
router.get("/:id", (req, res) => {
  const comida = db
    .prepare("SELECT * FROM alimentos WHERE id = ? AND es_compuesto = 1")
    .get(req.params.id);
  if (!comida) return res.status(404).json({ error: "Comida no encontrada" });

  const ingredientes = db
    .prepare(
      `SELECT i.id, i.alimento_id, i.gramos, a.nombre
       FROM ingredientes i JOIN alimentos a ON a.id = i.alimento_id
       WHERE i.compuesto_id = ? ORDER BY i.id`
    )
    .all(req.params.id);

  res.json({ ...comida, ingredientes });
});

// POST /api/compuestos -> crea una comida
router.post("/", (req, res) => {
  const datos = validar(req.body);
  if (datos.error) return res.status(400).json({ error: datos.error });

  const id = enTransaccion(() => {
    const info = db
      .prepare("INSERT INTO alimentos (nombre, es_compuesto) VALUES (?, 1)")
      .run(datos.nombre);
    const nuevoId = Number(info.lastInsertRowid);
    guardarIngredientes(nuevoId, datos.ingredientes);
    recalcularCompuesto(nuevoId);
    return nuevoId;
  });

  res.status(201).json(db.prepare("SELECT * FROM alimentos WHERE id = ?").get(id));
});

// PUT /api/compuestos/:id -> edita nombre e ingredientes de una comida
router.put("/:id", (req, res) => {
  const id = Number(req.params.id);
  const existente = db
    .prepare("SELECT id FROM alimentos WHERE id = ? AND es_compuesto = 1")
    .get(id);
  if (!existente) return res.status(404).json({ error: "Comida no encontrada" });

  const datos = validar(req.body);
  if (datos.error) return res.status(400).json({ error: datos.error });

  enTransaccion(() => {
    db.prepare("UPDATE alimentos SET nombre = ? WHERE id = ?").run(datos.nombre, id);
    db.prepare("DELETE FROM ingredientes WHERE compuesto_id = ?").run(id);
    guardarIngredientes(id, datos.ingredientes);
    recalcularCompuesto(id);
  });

  res.json(db.prepare("SELECT * FROM alimentos WHERE id = ?").get(id));
});

// Para borrar una comida se usa DELETE /api/alimentos/:id (sus ingredientes se
// borran solos por el ON DELETE CASCADE).

module.exports = router;
