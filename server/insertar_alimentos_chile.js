// Script de una sola ejecución: inserta ~40 alimentos comunes en Chile (con sus
// valores nutricionales de referencia por cada 100 g) directamente en tu base
// de datos (server/data/nutricion.db), usando el mismo motor (node:sqlite) y
// las mismas tablas que ya usa la app.
//
// Cómo correrlo (una sola vez):
//   1. Abre una terminal en la carpeta "server" del proyecto:
//        cd D:\Programacion\macros\server
//   2. Ejecuta:
//        node insertar_alimentos_chile.js
//
// Puedes dejar la app corriendo (npm run dev) mientras lo ejecutas, o detenerla
// antes si prefieres; cualquiera de las dos formas funciona.
//
// El script no duplica alimentos: si ya existe uno con el mismo nombre, lo salta.

const db = require("./db");
const { NUTRIENTE_KEYS } = require("./nutrientes");
const alimentos = require("./seed_alimentos_chile");

const cols = ["nombre", ...NUTRIENTE_KEYS];
const placeholders = cols.map((c) => `@${c}`).join(", ");
const insertar = db.prepare(`INSERT INTO alimentos (${cols.join(", ")}) VALUES (${placeholders})`);
const buscarPorNombre = db.prepare("SELECT id FROM alimentos WHERE nombre = ?");

let insertados = 0;
let saltados = 0;

for (const alimento of alimentos) {
  const yaExiste = buscarPorNombre.get(alimento.nombre);
  if (yaExiste) {
    saltados++;
    continue;
  }

  const valores = { nombre: alimento.nombre };
  for (const key of NUTRIENTE_KEYS) {
    valores[key] = typeof alimento[key] === "number" ? alimento[key] : 0;
  }

  insertar.run(valores);
  insertados++;
}

console.log(`\nListo. Alimentos insertados: ${insertados}. Ya existían (saltados): ${saltados}.`);
console.log("Ábrelos en la app, pestaña 'Alimentos', para verlos.\n");
