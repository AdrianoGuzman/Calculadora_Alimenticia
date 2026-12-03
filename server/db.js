const fs = require("fs");
const path = require("path");
const { NUTRIENTE_KEYS, METAS_KEYS, METAS_DEFAULT } = require("./nutrientes");

// Usamos el módulo SQLite incorporado en Node (node:sqlite) en vez de un paquete
// externo como better-sqlite3: así no hace falta compilar nada nativo (ni Python,
// ni Visual Studio Build Tools) para instalar el proyecto en Windows.
let DatabaseSync;
try {
  ({ DatabaseSync } = require("node:sqlite"));
} catch (err) {
  console.error(
    "\nNo se pudo cargar el módulo 'node:sqlite'.\n" +
      "Necesitas Node.js 22.5 o superior. Si tu versión de Node es anterior a la 23.4,\n" +
      "prueba iniciando el servidor con: node --experimental-sqlite server.js\n" +
      `Versión de Node detectada: ${process.version}\n`
  );
  throw err;
}

const DATA_DIR = path.join(__dirname, "data");
fs.mkdirSync(DATA_DIR, { recursive: true });

const DB_PATH = path.join(DATA_DIR, "nutricion.db");
const db = new DatabaseSync(DB_PATH);
db.exec("PRAGMA journal_mode = WAL;");
db.exec("PRAGMA foreign_keys = ON;");

function crearTablas() {
  const columnasAlimentos = NUTRIENTE_KEYS.map((k) => `${k} REAL NOT NULL DEFAULT 0`).join(",\n    ");

  db.exec(`
    CREATE TABLE IF NOT EXISTS alimentos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nombre TEXT NOT NULL,
      ${columnasAlimentos}
    );

    CREATE TABLE IF NOT EXISTS registros (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      alimento_id INTEGER NOT NULL REFERENCES alimentos(id) ON DELETE CASCADE,
      fecha TEXT NOT NULL,
      gramos REAL NOT NULL,
      creado_en TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS metas (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      ${METAS_KEYS.map((k) => `${k} REAL NOT NULL DEFAULT 0`).join(",\n      ")}
    );

    -- Ingredientes de las comidas (alimentos compuestos). Una comida es una fila
    -- más de "alimentos" (es_compuesto = 1) cuyos valores por 100 g se calculan
    -- a partir de estos ingredientes.
    CREATE TABLE IF NOT EXISTS ingredientes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      compuesto_id INTEGER NOT NULL REFERENCES alimentos(id) ON DELETE CASCADE,
      alimento_id INTEGER NOT NULL REFERENCES alimentos(id),
      gramos REAL NOT NULL
    );
  `);

  // Migración: las bases de datos creadas antes de existir las comidas no
  // tienen estas columnas; se agregan sin tocar los datos que ya hay.
  const columnas = db.prepare("PRAGMA table_info(alimentos)").all().map((c) => c.name);
  if (!columnas.includes("es_compuesto")) {
    db.exec("ALTER TABLE alimentos ADD COLUMN es_compuesto INTEGER NOT NULL DEFAULT 0;");
  }
  if (!columnas.includes("peso_total")) {
    db.exec("ALTER TABLE alimentos ADD COLUMN peso_total REAL;");
  }

  const metaRow = db.prepare("SELECT id FROM metas WHERE id = 1").get();
  if (!metaRow) {
    const cols = METAS_KEYS.join(", ");
    const placeholders = METAS_KEYS.map((k) => `@${k}`).join(", ");
    db.prepare(`INSERT INTO metas (id, ${cols}) VALUES (1, ${placeholders})`).run(METAS_DEFAULT);
  }
}

crearTablas();

module.exports = db;
