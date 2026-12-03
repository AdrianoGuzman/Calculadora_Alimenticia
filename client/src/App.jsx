import React, { useState } from "react";
import RegistroDiario from "./pages/RegistroDiario.jsx";
import Alimentos from "./pages/Alimentos.jsx";
import Comidas from "./pages/Comidas.jsx";
import Progreso from "./pages/Progreso.jsx";
import Metas from "./pages/Metas.jsx";
import Sugerencias from "./pages/Sugerencias.jsx";

const TABS = [
  { id: "registro", label: "Registro diario" },
  { id: "alimentos", label: "Alimentos" },
  { id: "comidas", label: "Comidas" },
  { id: "progreso", label: "Progreso" },
  { id: "metas", label: "Metas" },
  { id: "sugerencias", label: "Sugerencias" },
];

export default function App() {
  const [tab, setTab] = useState("registro");

  return (
    <div className="app">
      <header className="app-header">
        <h1>Nutrición: Macros &amp; Micros</h1>
        <nav className="tabs">
          {TABS.map((t) => (
            <button
              key={t.id}
              className={tab === t.id ? "tab activo" : "tab"}
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </nav>
      </header>

      <main className="app-main">
        {tab === "registro" && <RegistroDiario />}
        {tab === "alimentos" && <Alimentos />}
        {tab === "comidas" && <Comidas />}
        {tab === "progreso" && <Progreso />}
        {tab === "metas" && <Metas />}
        {tab === "sugerencias" && <Sugerencias />}
      </main>
    </div>
  );
}
