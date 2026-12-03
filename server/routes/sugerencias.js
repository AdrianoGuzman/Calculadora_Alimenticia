const express = require("express");
const db = require("../db");
const { NUTRIENTE_KEYS } = require("../nutrientes");
const { sugerir } = require("../optimizador");

const router = express.Router();

function numeroEntre(valor, min, max, porDefecto) {
  const n = parseFloat(valor);
  if (!Number.isFinite(n)) return porDefecto;
  return Math.min(max, Math.max(min, n));
}

// Lo que ya se registró en una fecha (para el modo "completar el día").
function totalesDelDia(fecha) {
  const fila = db
    .prepare(
      `SELECT ${NUTRIENTE_KEYS.map((k) => `COALESCE(SUM(a.${k} * r.gramos / 100), 0) AS ${k}`).join(", ")}
       FROM registros r JOIN alimentos a ON a.id = r.alimento_id
       WHERE r.fecha = ?`
    )
    .get(fecha);
  const totales = {};
  for (const k of NUTRIENTE_KEYS) totales[k] = fila[k];
  return totales;
}

// POST /api/sugerencias
// { modo: "completar" | "desde_cero", fecha, alimentos_ids?, max_alimentos?,
//   max_comidas?, max_gramos?, max_porciones? }
router.post("/", (req, res) => {
  const modo = req.body.modo === "desde_cero" ? "desde_cero" : "completar";
  const fecha = req.body.fecha || new Date().toISOString().slice(0, 10);
  const opciones = {
    // Armar un día entero necesita más variedad que completar lo que falta.
    maxAlimentos: Math.round(numeroEntre(req.body.max_alimentos, 0, 15, modo === "desde_cero" ? 8 : 5)),
    maxComidas: Math.round(numeroEntre(req.body.max_comidas, 0, 6, 3)),
    maxGramos: numeroEntre(req.body.max_gramos, 25, 1000, 200),
    maxPorciones: Math.round(numeroEntre(req.body.max_porciones, 0.5, 5, 1.5) * 2) / 2,
  };

  let alimentos = db.prepare("SELECT * FROM alimentos").all();
  if (Array.isArray(req.body.alimentos_ids)) {
    const permitidos = new Set(req.body.alimentos_ids.map(Number));
    alimentos = alimentos.filter((a) => permitidos.has(a.id));
  }
  if (alimentos.length === 0) {
    return res.status(400).json({ error: "Elige al menos un alimento o comida que se pueda usar." });
  }

  const metas = db.prepare("SELECT * FROM metas WHERE id = 1").get();
  delete metas.id;

  const base = {};
  if (modo === "completar") Object.assign(base, totalesDelDia(fecha));
  else for (const k of NUTRIENTE_KEYS) base[k] = 0;

  const resultado = sugerir({ alimentos, metas, base, opciones });
  res.json({ modo, fecha, opciones, base, metas, ...resultado });
});

module.exports = router;
