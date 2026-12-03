const express = require("express");
const db = require("../db");
const { NUTRIENTE_KEYS } = require("../nutrientes");
const { recalcularCompuestosQueUsan, comidasQueUsan } = require("../compuestos");

const router = express.Router();

function limpiarNumeros(data) {
  const limpio = {};
  for (const key of NUTRIENTE_KEYS) {
    const val = parseFloat(data[key]);
    limpio[key] = Number.isFinite(val) ? val : 0;
  }
  return limpio;
}

// GET /api/alimentos?q=texto  -> lista / busca alimentos
router.get("/", (req, res) => {
  const q = (req.query.q || "").trim();
  let rows;
  if (q) {
    rows = db
      .prepare("SELECT * FROM alimentos WHERE nombre LIKE ? ORDER BY nombre COLLATE NOCASE")
      .all(`%${q}%`);
  } else {
    rows = db.prepare("SELECT * FROM alimentos ORDER BY nombre COLLATE NOCASE").all();
  }
  res.json(rows);
});

// GET /api/alimentos/:id
router.get("/:id", (req, res) => {
  const row = db.prepare("SELECT * FROM alimentos WHERE id = ?").get(req.params.id);
  if (!row) return res.status(404).json({ error: "Alimento no encontrado" });
  res.json(row);
});

// POST /api/alimentos  -> crea un alimento nuevo (valores por cada 100g)
router.post("/", (req, res) => {
  const nombre = (req.body.nombre || "").trim();
  if (!nombre) return res.status(400).json({ error: "El nombre es obligatorio" });

  const valores = limpiarNumeros(req.body);
  const cols = ["nombre", ...NUTRIENTE_KEYS];
  const placeholders = cols.map((c) => `@${c}`).join(", ");

  const info = db
    .prepare(`INSERT INTO alimentos (${cols.join(", ")}) VALUES (${placeholders})`)
    .run({ nombre, ...valores });

  const creado = db.prepare("SELECT * FROM alimentos WHERE id = ?").get(info.lastInsertRowid);
  res.status(201).json(creado);
});

// PUT /api/alimentos/:id -> edita un alimento existente
router.put("/:id", (req, res) => {
  const existente = db.prepare("SELECT id, es_compuesto FROM alimentos WHERE id = ?").get(req.params.id);
  if (!existente) return res.status(404).json({ error: "Alimento no encontrado" });
  if (existente.es_compuesto) {
    return res
      .status(400)
      .json({ error: "Esta es una comida: sus valores salen de sus ingredientes. Edítala en la pestaña Comidas." });
  }

  const nombre = (req.body.nombre || "").trim();
  if (!nombre) return res.status(400).json({ error: "El nombre es obligatorio" });

  const valores = limpiarNumeros(req.body);
  const sets = ["nombre = @nombre", ...NUTRIENTE_KEYS.map((k) => `${k} = @${k}`)];

  db.prepare(`UPDATE alimentos SET ${sets.join(", ")} WHERE id = @id`).run({
    id: req.params.id,
    nombre,
    ...valores,
  });

  // Las comidas que usan este alimento cambian si cambian sus valores.
  recalcularCompuestosQueUsan(Number(req.params.id));

  const actualizado = db.prepare("SELECT * FROM alimentos WHERE id = ?").get(req.params.id);
  res.json(actualizado);
});

// DELETE /api/alimentos/:id  (sirve para alimentos simples y para comidas)
router.delete("/:id", (req, res) => {
  const enUso = comidasQueUsan(Number(req.params.id));
  if (enUso.length > 0) {
    return res.status(409).json({
      error: `No se puede eliminar: se usa como ingrediente en ${enUso.join(", ")}. Quítalo de esas comidas primero.`,
    });
  }

  const info = db.prepare("DELETE FROM alimentos WHERE id = ?").run(req.params.id);
  if (info.changes === 0) return res.status(404).json({ error: "Alimento no encontrado" });
  res.status(204).end();
});

module.exports = router;
