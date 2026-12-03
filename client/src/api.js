// Pequeño cliente HTTP para hablar con la API local (server/).

async function manejarRespuesta(res) {
  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error((data && data.error) || `Error HTTP ${res.status}`);
  }
  return data;
}

export const api = {
  // Alimentos
  listarAlimentos: (q = "") =>
    fetch(`/api/alimentos${q ? `?q=${encodeURIComponent(q)}` : ""}`).then(manejarRespuesta),
  crearAlimento: (datos) =>
    fetch("/api/alimentos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(datos),
    }).then(manejarRespuesta),
  actualizarAlimento: (id, datos) =>
    fetch(`/api/alimentos/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(datos),
    }).then(manejarRespuesta),
  eliminarAlimento: (id) =>
    fetch(`/api/alimentos/${id}`, { method: "DELETE" }).then(manejarRespuesta),

  // Registro diario
  obtenerRegistros: (fecha) =>
    fetch(`/api/registros?fecha=${encodeURIComponent(fecha)}`).then(manejarRespuesta),
  agregarRegistro: (datos) =>
    fetch("/api/registros", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(datos),
    }).then(manejarRespuesta),
  eliminarRegistro: (id) =>
    fetch(`/api/registros/${id}`, { method: "DELETE" }).then(manejarRespuesta),

  // Metas
  obtenerMetas: () => fetch("/api/metas").then(manejarRespuesta),
  actualizarMetas: (datos) =>
    fetch("/api/metas", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(datos),
    }).then(manejarRespuesta),
  resetearMetas: () => fetch("/api/metas/reset", { method: "POST" }).then(manejarRespuesta),

  // Comidas (alimentos compuestos). Para borrar una se usa eliminarAlimento.
  listarComidas: () => fetch("/api/compuestos").then(manejarRespuesta),
  obtenerComida: (id) => fetch(`/api/compuestos/${id}`).then(manejarRespuesta),
  crearComida: (datos) =>
    fetch("/api/compuestos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(datos),
    }).then(manejarRespuesta),
  actualizarComida: (id, datos) =>
    fetch(`/api/compuestos/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(datos),
    }).then(manejarRespuesta),

  // Sugerencias (optimizador)
  sugerir: (datos) =>
    fetch("/api/sugerencias", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(datos),
    }).then(manejarRespuesta),
};

export function hoyISO() {
  return new Date().toISOString().slice(0, 10);
}
