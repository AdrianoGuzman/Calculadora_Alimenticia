const express = require("express");
const db = require("../db");
const { NUTRIENTE_KEYS } = require("../nutrientes");

const router = express.Router();

function hoyISO() {
  return new Date().toISOString().slice(0, 10);
}

// GET /api/registros?fecha=YYYY-MM-DD -> registros del día con datos del alimento y totales ya escalados
router.get("/", (req, res) => {
  const fecha = req.query.fecha || hoyISO();

  const filas = db
    .prepare(
      `SELECT r.id, r.fecha, r.gramos, r.alimento_id, a.nombre, ${NUTRIENTE_KEYS.map((k) => `a.${k}`).join(", ")}
       FROM registros r
       JOIN alimentos a ON a.id = r.alimento_id
       WHERE r.fecha = ?
       ORDER BY r.creado_en ASC`
    )
    .all(fecha);

  const registros = filas.map((f) => {
    const factor = f.gramos / 100;
    const nutrientes = {};
    for (const key of NUTRIENTE_KEYS) {
      nutrientes[key] = f[key] * factor;
    }
    return {
      id: f.id,
      fecha: f.fecha,
      gramos: f.gramos,
      alimento_id: f.alimento_id,
      nombre: f.nombre,
      ...nutrientes,
    };
  });

  const totales = {};
  for (const key of NUTRIENTE_KEYS) totales[key] = 0;
  for (const r of registros) {
    for (const key of NUTRIENTE_KEYS) totales[key] += r[key];
  }

  res.json({ fecha, registros, totales });
});

// POST /api/registros -> agrega un alimento consumido en una fecha
router.post("/", (req, res) => {
  const { alimento_id, gramos, fecha } = req.body;

  if (!alimento_id || !gramos || Number(gramos) <= 0) {
    return res.status(400).json({ error: "alimento_id y gramos (> 0) son obligatorios" });
  }

  const alimento = db.prepare("SELECT id FROM alimentos WHERE id = ?").get(alimento_id);
  if (!alimento) return res.status(404).json({ error: "Alimento no encontrado" });

  const info = db
    .prepare("INSERT INTO registros (alimento_id, gramos, fecha) VALUES (?, ?, ?)")
    .run(alimento_id, Number(gramos), fecha || hoyISO());

  res.status(201).json({ id: info.lastInsertRowid });
});

// DELETE /api/registros/:id
router.delete("/:id", (req, res) => {
  const info = db.prepare("DELETE FROM registros WHERE id = ?").run(req.params.id);
  if (info.changes === 0) return res.status(404).json({ error: "Registro no encontrado" });
  res.status(204).end();
});

module.exports = router;
