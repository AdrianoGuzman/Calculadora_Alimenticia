// Definición centralizada de todos los nutrientes que maneja la app.
// key: nombre de columna en la base de datos / clave en JSON
// label: nombre para mostrar en la interfaz
// unit: unidad de medida
// group: "macro" | "vitamina" | "mineral"
// hasGoal: si tiene una meta diaria de referencia (RDI aproximado)

const NUTRIENTES = [
  // ---- Macronutrientes ----
  { key: "calorias", label: "Calorías", unit: "kcal", group: "macro", hasGoal: true },
  { key: "proteina", label: "Proteína", unit: "g", group: "macro", hasGoal: true },
  { key: "carbohidratos", label: "Carbohidratos (total)", unit: "g", group: "macro", hasGoal: true },
  { key: "azucar", label: "Azúcar", unit: "g", group: "macro", hasGoal: true },
  { key: "fibra", label: "Fibra", unit: "g", group: "macro", hasGoal: true },
  { key: "almidon", label: "Almidón", unit: "g", group: "macro", hasGoal: false },
  { key: "grasa_total", label: "Grasas totales", unit: "g", group: "macro", hasGoal: true },
  { key: "grasa_saturada", label: "Grasas saturadas", unit: "g", group: "macro", hasGoal: true },
  { key: "grasa_mono", label: "Grasas monoinsaturadas", unit: "g", group: "macro", hasGoal: true },
  { key: "grasa_poli", label: "Grasas poliinsaturadas", unit: "g", group: "macro", hasGoal: true },
  { key: "grasa_trans", label: "Grasas trans", unit: "g", group: "macro", hasGoal: true },
  { key: "omega3", label: "Omega-3", unit: "g", group: "macro", hasGoal: true },
  { key: "omega6", label: "Omega-6", unit: "g", group: "macro", hasGoal: true },

  // ---- Vitaminas ----
  { key: "vitamina_a", label: "Vitamina A (Retinol)", unit: "mcg", group: "vitamina", hasGoal: true },
  { key: "vitamina_b1", label: "Vitamina B1 (Tiamina)", unit: "mcg", group: "vitamina", hasGoal: true },
  { key: "vitamina_b2", label: "Vitamina B2 (Riboflavina)", unit: "mcg", group: "vitamina", hasGoal: true },
  { key: "vitamina_b3", label: "Vitamina B3 (Niacina)", unit: "mg", group: "vitamina", hasGoal: true },
  { key: "vitamina_b5", label: "Vitamina B5 (Ác. Pantoténico)", unit: "mg", group: "vitamina", hasGoal: true },
  { key: "vitamina_b6", label: "Vitamina B6 (Piridoxina)", unit: "mcg", group: "vitamina", hasGoal: true },
  { key: "vitamina_b7", label: "Vitamina B7 (Biotina)", unit: "mcg", group: "vitamina", hasGoal: true },
  { key: "vitamina_b9", label: "Vitamina B9 (Ác. Fólico)", unit: "mcg", group: "vitamina", hasGoal: true },
  { key: "vitamina_b12", label: "Vitamina B12 (Cobalamina)", unit: "mcg", group: "vitamina", hasGoal: true },
  { key: "vitamina_c", label: "Vitamina C", unit: "mg", group: "vitamina", hasGoal: true },
  { key: "vitamina_d", label: "Vitamina D", unit: "mcg", group: "vitamina", hasGoal: true },
  { key: "vitamina_e", label: "Vitamina E", unit: "mg", group: "vitamina", hasGoal: true },
  { key: "vitamina_k", label: "Vitamina K", unit: "mcg", group: "vitamina", hasGoal: true },
  { key: "colina", label: "Colina", unit: "mg", group: "vitamina", hasGoal: true },

  // ---- Minerales ----
  { key: "calcio", label: "Calcio", unit: "mg", group: "mineral", hasGoal: true },
  { key: "hierro", label: "Hierro", unit: "mg", group: "mineral", hasGoal: true },
  { key: "magnesio", label: "Magnesio", unit: "mg", group: "mineral", hasGoal: true },
  { key: "fosforo", label: "Fósforo", unit: "mg", group: "mineral", hasGoal: true },
  { key: "potasio", label: "Potasio", unit: "mg", group: "mineral", hasGoal: true },
  { key: "sodio", label: "Sodio", unit: "mg", group: "mineral", hasGoal: true },
  { key: "zinc", label: "Zinc", unit: "mg", group: "mineral", hasGoal: true },
  { key: "yodo", label: "Yodo", unit: "mcg", group: "mineral", hasGoal: true },
  { key: "selenio", label: "Selenio", unit: "mcg", group: "mineral", hasGoal: true },
  { key: "cobre", label: "Cobre", unit: "mcg", group: "mineral", hasGoal: true },
  { key: "manganeso", label: "Manganeso", unit: "mcg", group: "mineral", hasGoal: true },
  { key: "molibdeno", label: "Molibdeno", unit: "mcg", group: "mineral", hasGoal: true },
  { key: "cromo", label: "Cromo", unit: "mcg", group: "mineral", hasGoal: true },
  { key: "cloruro", label: "Cloruro", unit: "mg", group: "mineral", hasGoal: true },
];

// Metas diarias de referencia (valores por defecto, editables desde la app)
const METAS_DEFAULT = {
  calorias: 2000,
  proteina: 144,
  carbohidratos: 180,
  azucar: 40,
  fibra: 33,
  grasa_total: 80,
  grasa_saturada: 21.6,
  grasa_mono: 32,
  grasa_poli: 26.4,
  grasa_trans: 0.1,
  omega3: 0.5,
  omega6: 5,

  vitamina_a: 900,
  vitamina_b1: 1200,
  vitamina_b2: 1300,
  vitamina_b3: 16,
  vitamina_b5: 5,
  vitamina_b6: 1700,
  vitamina_b7: 30,
  vitamina_b9: 400,
  vitamina_b12: 2.4,
  vitamina_c: 90,
  vitamina_d: 20,
  vitamina_e: 15,
  vitamina_k: 120,
  colina: 550,

  calcio: 1300,
  hierro: 8,
  magnesio: 420,
  fosforo: 1250,
  potasio: 4700,
  sodio: 2300,
  zinc: 11,
  yodo: 150,
  selenio: 55,
  cobre: 900,
  manganeso: 2300,
  molibdeno: 45,
  cromo: 35,
  cloruro: 2500,
};

const NUTRIENTE_KEYS = NUTRIENTES.map((n) => n.key);
const METAS_KEYS = NUTRIENTES.filter((n) => n.hasGoal).map((n) => n.key);

module.exports = { NUTRIENTES, METAS_DEFAULT, NUTRIENTE_KEYS, METAS_KEYS };
