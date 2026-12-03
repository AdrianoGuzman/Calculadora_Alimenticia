// Espejo de server/nutrientes.js (formato ESM para el frontend).
// Si agregas o cambias un nutriente, actualiza ambos archivos.

export const NUTRIENTES = [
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

export const GRUPOS = [
  { id: "macro", titulo: "Macronutrientes" },
  { id: "vitamina", titulo: "Vitaminas" },
  { id: "mineral", titulo: "Minerales" },
];

export function nutrientesPorGrupo(grupo) {
  return NUTRIENTES.filter((n) => n.group === grupo);
}
