// Configuración de la aplicación Express.
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { manejarErrores } from "./middlewares/index.js";
import rutas from "./routes/index.js";
import { config } from "./utils/config.js";

export const app = express();
app.set("trust proxy", 1);
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({ origin: config.frontendUrl }));
app.use(express.json({ limit: "100kb" }));

app.use("/api", rutas);
app.use("/api", (_req, res) => res.status(404).json({ error: "Ruta no encontrada." }));

// En producción, el mismo servidor entrega la versión compilada del frontend.
const web = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../frontend/dist");
if (existsSync(web)) {
  app.use(express.static(web));
  app.get("*", (_req, res) => res.sendFile(path.join(web, "index.html")));
}

app.use(manejarErrores);
