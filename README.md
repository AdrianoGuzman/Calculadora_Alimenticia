# Nutrición: Macros & Micros (uso local / localhost)

App para llevar registro de alimentos, macronutrientes y micronutrientes, con metas diarias y
seguimiento de progreso. Pensada solo para correr en tu computador (`localhost`), sin necesidad de
subirla a internet.

Se basa en el prototipo que ya tenías en `xampp/htdocs/Macros` (HTML + PHP + MySQL), reescrito como:

- **Backend**: Node.js + Express + SQLite. Usa el módulo `node:sqlite` incorporado en Node (no
  `better-sqlite3` ni ningún paquete externo de base de datos), así que no hace falta compilar
  nada nativo ni instalar Python/Visual Studio Build Tools en Windows. Tampoco necesitas MySQL ni
  XAMPP.
- **Frontend**: React + Vite.

## Requisitos

- [Node.js](https://nodejs.org/) **22.5 o superior** instalado en tu computador (incluye `npm`).
  Si tu Node es anterior a la versión 23.4, el servidor te lo va a pedir: en ese caso corre
  `node --experimental-sqlite server.js` en vez de `npm run dev` dentro de `server/`.
- Conexión a internet **solo la primera vez**, para descargar las dependencias con `npm install`.
  Después de eso, la app corre 100% en local sin internet.

## Estructura del proyecto

```
macros-app/
├─ server/          Backend (API en http://localhost:4000)
│  ├─ server.js
│  ├─ db.js           Crea la base de datos SQLite (server/data/nutricion.db) y sus tablas
│  ├─ nutrientes.js    Lista de todos los nutrientes y metas por defecto
│  └─ routes/          alimentos.js, registros.js, metas.js
├─ client/          Frontend (React + Vite, http://localhost:5173)
│  └─ src/
│     ├─ pages/        RegistroDiario, Alimentos, Progreso, Metas
│     ├─ components/    FormularioNutrientes, BarraProgreso
│     └─ nutrientes.js  Espejo de server/nutrientes.js para el frontend
└─ package.json      Scripts de conveniencia para correr todo junto
```

## Instalación (una sola vez)

Abre una terminal en la carpeta `macros-app` y ejecuta:

```bash
npm run install:all
```

Esto instala las dependencias tanto del `server` como del `client`. Si prefieres hacerlo a mano:

```bash
cd server && npm install
cd ../client && npm install
```

## Cómo correr la app

**Opción 1 — un solo comando** (instala primero `concurrently` en la raíz con `npm install`):

```bash
npm install        # solo la primera vez, instala "concurrently"
npm run dev
```

**Opción 2 — dos terminales** (no requiere instalar nada extra en la raíz):

Terminal 1:
```bash
cd server
npm run dev
```

Terminal 2:
```bash
cd client
npm run dev
```

Luego abre en tu navegador: **http://localhost:5173**

El frontend (Vite) redirige automáticamente las peticiones `/api/...` hacia el backend en el
puerto 4000, así que no necesitas configurar nada más.

## Qué puedes hacer en la app

1. **Alimentos**: crea, edita, busca y elimina alimentos. Cada alimento guarda sus valores
   nutricionales **por cada 100 g**: proteína, carbohidratos (azúcar, fibra, almidón), grasas
   (saturadas, mono, poli, trans, omega-3/6), calorías, 14 vitaminas y 14 minerales.
2. **Registro diario**: elige una fecha, selecciona un alimento y cuántos gramos comiste. La app
   calcula automáticamente los nutrientes según el peso indicado y muestra el resumen del día.
3. **Progreso**: compara los totales del día seleccionado contra tus metas, con barras de progreso
   por cada nutriente (rojo &lt;50%, amarillo 50-99%, verde ≥100%).
4. **Metas**: edita tus metas diarias de referencia para cada nutriente, o restáuralas a los
   valores por defecto en cualquier momento.

## Datos y respaldo

Toda la información se guarda en un solo archivo: `server/data/nutricion.db` (SQLite). Puedes
copiar ese archivo para respaldarlo, o borrarlo para empezar de cero (se vuelve a crear vacío la
próxima vez que inicies el servidor).

## Problemas comunes en Windows

- **"La ejecución de scripts está deshabilitada en este sistema"**: es la política de PowerShell,
  no un problema del proyecto. Usa `npm.cmd run dev` en vez de `npm run dev`, o corre
  `Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned` una sola vez, o usa el
  Símbolo del sistema (cmd) en lugar de PowerShell.
- **Errores de compilación con `node-gyp` / "Could not find any Python installation"**: ya no
  debería pasar, porque el proyecto no usa paquetes con código nativo (usa `node:sqlite`, incluido
  en Node). Si de todas formas ves este error, probablemente quedó instalado algo viejo: borra
  `server/node_modules` y `server/package-lock.json` y vuelve a correr `npm install` dentro de
  `server/`.

## Nota sobre este proyecto

Este código se generó y revisó línea por línea, pero no pudo probarse en vivo (`npm install` +
levantar los servidores) dentro del entorno donde se escribió, porque ese entorno tiene bloqueado
el acceso a los repositorios de paquetes (npm) por política de red. Debería instalar y correr sin
problema en tu computador, que tiene acceso normal a internet — si al ejecutar `npm run dev`
aparece algún error, cuéntame el mensaje exacto y lo arreglamos.
