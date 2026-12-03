const express = require("express");
const db = require("../db");
const { METAS_KEYS, METAS_DEFAULT } = require("../nutrientes");

const router = express.Router();

// GET /api/metas -> obtiene las metas diarias actuales
router.get("/", (req, res) => {
  const row = db.prepare("SELECT * FROM metas WHERE id = 1").get();
  delete row.id;
  res.json(row);
});

// PUT /api/metas -> actualiza una o varias metas
router.put("/", (req, res) => {
  const valores = {};
  for (const key of METAS_KEYS) {
    const val = parseFloat(req.body[key]);
    valores[key] = Number.isFinite(val) ? val : METAS_DEFAULT[key];
  }

  const sets = METAS_KEYS.map((k) => `${k} = @${k}`).join(", ");
  db.prepare(`UPDATE metas SET ${sets} WHERE id = 1`).run(valores);

  const actualizado = db.prepare("SELECT * FROM metas WHERE id = 1").get();
  delete actualizado.id;
  res.json(actualizado);
});

// POST /api/metas/reset -> vuelve a los valores por defecto
router.post("/reset", (req, res) => {
  const sets = METAS_KEYS.map((k) => `${k} = @${k}`).join(", ");
  db.prepare(`UPDATE metas SET ${sets} WHERE id = 1`).run(METAS_DEFAULT);
  const actualizado = db.prepare("SELECT * FROM metas WHERE id = 1").get();
  delete actualizado.id;
  res.json(actualizado);
});

module.exports = router;
