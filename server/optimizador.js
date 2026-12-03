// Optimizador de sugerencias: busca qué comidas (en porciones) y qué alimentos
// (en gramos) combinar para acercarse lo más posible a las metas del día.
//
// Cómo funciona, en simple:
//  - Cada comida/alimento permitido es una variable: cuántas porciones o
//    cuántos gramos usar (entre 0 y un máximo).
//  - Cada nutriente tiene un "castigo" según qué tan lejos queda de su meta,
//    medido en % de la meta para que todos pesen parecido:
//      min   -> se castiga quedarse corto (vitaminas, minerales, proteína, fibra)
//      max   -> se castiga pasarse (sodio, azúcar, grasas saturadas)
//      rango -> se castiga alejarse hacia cualquier lado (calorías, carbos, grasas)
//    El castigo crece con el cuadrado de la diferencia, así que conviene repartir
//    los faltantes en vez de dejar un nutriente muy abajo.
//  - Usar un alimento individual "cuesta" bastante más que usar una comida, así
//    que el resultado prefiere tus comidas y completa con alimentos sueltos.
//    También hay un costo que crece con la cantidad, para no sugerir montañas
//    de un solo alimento.
//  - Se minimiza la suma con un método de gradiente proyectado (FISTA). Es un
//    problema convexo: siempre llega al mejor resultado y tarda milisegundos.
//  - Al final se redondean las comidas a medias porciones, se limita la
//    cantidad de alimentos y se redondean los gramos a múltiplos de 5.
//
// No usa librerías externas.

const { NUTRIENTE_KEYS, METAS_KEYS } = require("./nutrientes");

// Nutrientes que el optimizador no intenta alcanzar.
const IGNORADOS = {
  vitamina_b7: "faltan datos en la mayoría de los alimentos",
  molibdeno: "faltan datos en la mayoría de los alimentos",
  cromo: "faltan datos en la mayoría de los alimentos",
  cloruro: "faltan datos en la mayoría de los alimentos",
  grasa_mono: "ya está incluida en las grasas totales",
  grasa_poli: "ya está incluida en las grasas totales",
  grasa_trans: "conviene evitarlas, no son una meta que alcanzar",
};

// Tipo de meta y peso de cada nutriente. Los que no aparecen son "min" con peso 1.
// "escala" (opcional) evita que una meta muy chica haga que cualquier gramo pese
// muchísimo: la diferencia se mide contra max(meta, escala).
const CONFIG = {
  calorias: { tipo: "rango", peso: 6, tolerancia: 0.05 },
  proteina: { tipo: "min", peso: 3 },
  carbohidratos: { tipo: "rango", peso: 2, tolerancia: 0.1 },
  grasa_total: { tipo: "rango", peso: 2, tolerancia: 0.1 },
  fibra: { tipo: "min", peso: 1.5 },
  azucar: { tipo: "max", peso: 1.5 },
  grasa_saturada: { tipo: "max", peso: 1.5 },
  sodio: { tipo: "max", peso: 1.5 },
};

// Ajustes del comportamiento (se pueden modificar para cambiar el estilo de las sugerencias).
const AJUSTES = {
  // Preferencia por las comidas: un alimento individual "cuesta" más que una comida.
  costoPorcionComida: 0.002,
  costo100gAlimento: 0.05,
  // Castigo extra que crece con el cuadrado de la cantidad: evita sugerir
  // cantidades enormes de un solo alimento y reparte mejor.
  costoCantidadComida: 0.01,
  costoCantidadAlimento: 0.03,
  // Topes según cuántas calorías tiene el alimento por 100 g.
  topesPorDensidad: [
    { desdeKcal: 400, maxGramos: 50 }, // frutos secos, semillas, harina
    { desdeKcal: 250, maxGramos: 100 }, // pan, queso, avena, carne molida
  ],
};

const GRAMOS_MINIMOS = 5; // menos que esto no vale la pena sugerirlo
const PASO_GRAMOS = 5;
const PASO_PORCION = 0.5;

function configDe(key) {
  return { tipo: "min", peso: 1, tolerancia: 0, ...(CONFIG[key] || {}) };
}

// ---------- Problema y función objetivo ----------

function crearProblema(variables, considerados, base, metas) {
  const filas = considerados.map((c) => {
    const denom = Math.max(metas[c.key], c.escala || 0);
    return {
      ...c,
      r0: ((base[c.key] || 0) - metas[c.key]) / denom,
      coef: variables.map((v) => (v.nutrientes[c.key] || 0) / denom),
    };
  });
  const costos = variables.map((v) => v.costo);
  const costos2 = variables.map((v) => v.costo2);

  // Cota de la curvatura para el primer tamaño de paso.
  let L = 0;
  for (const f of filas) {
    let norma2 = 0;
    for (const a of f.coef) norma2 += a * a;
    L += 2 * f.peso * norma2;
  }
  for (const c of costos2) L = Math.max(L, 2 * c);

  return { filas, costos, costos2, n: variables.length, L0: Math.max(L / 10, 1e-6) };
}

function castigo(r, f) {
  if (f.tipo === "min") return r < 0 ? f.peso * r * r : 0;
  if (f.tipo === "max") return r > 0 ? f.peso * r * r : 0;
  const e = Math.abs(r) - f.tolerancia;
  return e > 0 ? f.peso * e * e : 0;
}

function derivada(r, f) {
  if (f.tipo === "min") return r < 0 ? 2 * f.peso * r : 0;
  if (f.tipo === "max") return r > 0 ? 2 * f.peso * r : 0;
  const e = Math.abs(r) - f.tolerancia;
  return e > 0 ? 2 * f.peso * e * Math.sign(r) : 0;
}

function evaluar(prob, x, conGradiente) {
  let valor = 0;
  const grad = conGradiente ? prob.costos.map((c, i) => c + 2 * prob.costos2[i] * x[i]) : null;
  for (let i = 0; i < prob.n; i++) valor += prob.costos[i] * x[i] + prob.costos2[i] * x[i] * x[i];
  for (const f of prob.filas) {
    let r = f.r0;
    for (let i = 0; i < prob.n; i++) r += f.coef[i] * x[i];
    valor += castigo(r, f);
    if (conGradiente) {
      const d = derivada(r, f);
      if (d !== 0) for (let i = 0; i < prob.n; i++) grad[i] += d * f.coef[i];
    }
  }
  return { valor, grad };
}

// FISTA con búsqueda del tamaño de paso y reinicio cuando el objetivo sube.
function resolver(prob, lo, hi, x0, maxIter = 3000) {
  const n = prob.n;
  const recortar = (v, i) => Math.min(hi[i], Math.max(lo[i], v));
  let x = x0.map(recortar);
  let y = x.slice();
  let t = 1;
  let L = prob.L0;
  let fx = evaluar(prob, x, false).valor;

  for (let it = 0; it < maxIter; it++) {
    const { valor: fy, grad: gy } = evaluar(prob, y, true);
    let xn;
    let fxn;
    for (;;) {
      xn = y.map((v, i) => recortar(v - gy[i] / L, i));
      fxn = evaluar(prob, xn, false).valor;
      let lineal = 0;
      let dist2 = 0;
      for (let i = 0; i < n; i++) {
        const d = xn[i] - y[i];
        lineal += gy[i] * d;
        dist2 += d * d;
      }
      if (fxn <= fy + lineal + (L / 2) * dist2 + 1e-12 || L > 1e12) break;
      L *= 2;
    }

    if (fxn > fx) {
      // La inercia nos llevó a un punto peor: se reinicia desde x.
      y = x.slice();
      t = 1;
      continue;
    }

    let movimiento = 0;
    for (let i = 0; i < n; i++) movimiento = Math.max(movimiento, Math.abs(xn[i] - x[i]));
    const tn = (1 + Math.sqrt(1 + 4 * t * t)) / 2;
    y = xn.map((v, i) => recortar(v + ((t - 1) / tn) * (v - x[i]), i));
    x = xn;
    fx = fxn;
    t = tn;
    if (movimiento < 1e-7) break;
  }
  return { x, valor: fx };
}

// ---------- Procedimiento completo ----------

function sugerir({ alimentos, metas, base, opciones }) {
  const inicio = Date.now();

  const considerados = METAS_KEYS.filter((k) => !IGNORADOS[k] && metas[k] > 0).map((key) => ({
    key,
    ...configDe(key),
  }));

  // Variables: comidas en porciones (1 = receta completa), alimentos en unidades de 100 g.
  const variables = [];
  for (const a of alimentos) {
    if (a.es_compuesto) {
      if (!(a.peso_total > 0)) continue;
      const factor = a.peso_total / 100;
      const nutrientes = {};
      for (const k of NUTRIENTE_KEYS) nutrientes[k] = a[k] * factor;
      variables.push({
        alimento: a,
        esComida: true,
        gramosPorUnidad: a.peso_total,
        nutrientes,
        max: opciones.maxPorciones,
        costo: AJUSTES.costoPorcionComida,
        costo2: AJUSTES.costoCantidadComida,
      });
    } else {
      const tope = AJUSTES.topesPorDensidad.find((t) => a.calorias >= t.desdeKcal);
      const maxGramos = tope ? Math.min(tope.maxGramos, opciones.maxGramos) : opciones.maxGramos;
      variables.push({
        alimento: a,
        esComida: false,
        gramosPorUnidad: 100,
        nutrientes: a,
        max: maxGramos / 100,
        costo: AJUSTES.costo100gAlimento,
        costo2: AJUSTES.costoCantidadAlimento,
      });
    }
  }

  const prob = crearProblema(variables, considerados, base, metas);
  const n = variables.length;
  const lo = new Array(n).fill(0);
  const hi = variables.map((v) => v.max);
  const indicesComidas = variables.map((v, i) => (v.esComida ? i : -1)).filter((i) => i >= 0);
  const indicesAlimentos = variables.map((v, i) => (v.esComida ? -1 : i)).filter((i) => i >= 0);
  let resolucionesExtra = 0;

  let sol = resolver(prob, lo, hi, new Array(n).fill(0));

  // De los candidatos, el que menos empeora el resultado si se saca (sin recalcular).
  // Se usa esto y no "el de menos gramos" porque los alimentos densos (pan, avena,
  // frutos secos) aportan mucho con pocos gramos.
  function menosNecesario(candidatos) {
    let elegido = candidatos[0];
    let menorPerdida = Infinity;
    for (const i of candidatos) {
      const sinEste = sol.x.slice();
      sinEste[i] = 0;
      const perdida = evaluar(prob, sinEste, false).valor - sol.valor;
      if (perdida < menorPerdida) {
        menorPerdida = perdida;
        elegido = i;
      }
    }
    return elegido;
  }

  // 1) Como máximo N comidas: se descarta la menos necesaria y se recalcula.
  for (;;) {
    const usadas = indicesComidas.filter((i) => sol.x[i] > 1e-3);
    if (usadas.length <= opciones.maxComidas) break;
    const menor = menosNecesario(usadas);
    hi[menor] = 0;
    sol = resolver(prob, lo, hi, sol.x);
    resolucionesExtra++;
  }

  // 2) Comidas en medias porciones: se prueban las combinaciones de redondear
  //    hacia abajo o hacia arriba y se queda la mejor.
  const conPorcion = indicesComidas.filter((i) => hi[i] > 0 && sol.x[i] > 1e-3);
  for (const i of indicesComidas) if (!conPorcion.includes(i)) hi[i] = 0;
  if (conPorcion.length > 0) {
    const opcionesPorComida = conPorcion.map((i) => {
      const abajo = Math.floor(sol.x[i] / PASO_PORCION) * PASO_PORCION;
      const arriba = Math.min(Math.ceil(sol.x[i] / PASO_PORCION) * PASO_PORCION, variables[i].max);
      return [...new Set([abajo, arriba])];
    });
    let combinaciones = [[]];
    if (conPorcion.length <= 6) {
      for (const ops of opcionesPorComida) {
        combinaciones = combinaciones.flatMap((c) => ops.map((o) => [...c, o]));
      }
    } else {
      combinaciones = [conPorcion.map((i) => Math.round(sol.x[i] / PASO_PORCION) * PASO_PORCION)];
    }

    let mejor = null;
    for (const combo of combinaciones) {
      const loC = lo.slice();
      const hiC = hi.slice();
      conPorcion.forEach((i, j) => {
        loC[i] = combo[j];
        hiC[i] = combo[j];
      });
      const prueba = resolver(prob, loC, hiC, sol.x);
      resolucionesExtra++;
      if (!mejor || prueba.valor < mejor.sol.valor) mejor = { sol: prueba, combo };
    }
    conPorcion.forEach((i, j) => {
      lo[i] = mejor.combo[j];
      hi[i] = mejor.combo[j];
    });
    sol = mejor.sol;
  }

  // 3) Como máximo N alimentos, y nada de cantidades ínfimas: se descarta el
  //    menos necesario y se recalcula, hasta que todo cumpla.
  for (;;) {
    const usados = indicesAlimentos.filter((i) => hi[i] > 0 && sol.x[i] > 1e-4);
    const chicos = usados.filter((i) => sol.x[i] * 100 < GRAMOS_MINIMOS);
    if (usados.length <= opciones.maxAlimentos && chicos.length === 0) break;
    const menor = menosNecesario(chicos.length > 0 ? chicos : usados);
    hi[menor] = 0;
    sol = resolver(prob, lo, hi, sol.x);
    resolucionesExtra++;
  }

  // 4) Gramos redondeados a múltiplos de 5.
  const x = sol.x.map((v, i) => {
    if (variables[i].esComida) return v;
    const gramos = Math.round((v * 100) / PASO_GRAMOS) * PASO_GRAMOS;
    return Math.min(gramos, variables[i].max * 100) / 100;
  });

  // ---------- Resultado ----------
  const items = [];
  const totales = {};
  for (const k of NUTRIENTE_KEYS) totales[k] = base[k] || 0;

  variables.forEach((v, i) => {
    if (x[i] <= 1e-9) return;
    const aporte = {};
    for (const k of NUTRIENTE_KEYS) {
      aporte[k] = (v.nutrientes[k] || 0) * x[i];
      totales[k] += aporte[k];
    }
    items.push({
      alimento_id: v.alimento.id,
      nombre: v.alimento.nombre,
      es_compuesto: v.esComida ? 1 : 0,
      porciones: v.esComida ? x[i] : null,
      gramos: Math.round(x[i] * v.gramosPorUnidad * 10) / 10,
      aporte: {
        calorias: aporte.calorias,
        proteina: aporte.proteina,
        carbohidratos: aporte.carbohidratos,
        grasa_total: aporte.grasa_total,
      },
    });
  });
  // Primero las comidas, después los alimentos, cada grupo por cantidad.
  items.sort((a, b) => b.es_compuesto - a.es_compuesto || b.gramos - a.gramos);

  return {
    items,
    totales,
    considerados: considerados.map((c) => ({ key: c.key, tipo: c.tipo })),
    ignorados: Object.entries(IGNORADOS).map(([key, motivo]) => ({ key, motivo })),
    calculo: {
      variables: n,
      nutrientes: considerados.length,
      resoluciones: 1 + resolucionesExtra,
      milisegundos: Date.now() - inicio,
    },
  };
}

module.exports = { sugerir, IGNORADOS, CONFIG, AJUSTES };
