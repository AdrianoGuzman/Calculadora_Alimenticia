const express = require("express");
const cors = require("cors");

const alimentosRouter = require("./routes/alimentos");
const registrosRouter = require("./routes/registros");
const metasRouter = require("./routes/metas");
const compuestosRouter = require("./routes/compuestos");
const sugerenciasRouter = require("./routes/sugerencias");
const { NUTRIENTES } = require("./nutrientes");

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

app.get("/api/nutrientes", (req, res) => res.json(NUTRIENTES));
app.use("/api/alimentos", alimentosRouter);
app.use("/api/registros", registrosRouter);
app.use("/api/metas", metasRouter);
app.use("/api/compuestos", compuestosRouter);
app.use("/api/sugerencias", sugerenciasRouter);

app.get("/api/health", (req, res) => res.json({ ok: true }));

app.listen(PORT, () => {
  console.log(`API de nutrición corriendo en http://localhost:${PORT}`);
});
