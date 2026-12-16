// Definición de los endpoints de la API REST.
import { Router } from "express";
import rateLimit from "express-rate-limit";
import { AdminController, AuthController, ContactoController, CredencialController, PerfilController } from "../controllers/index.js";
import { requiereAdmin, requiereSesion, validar } from "../middlewares/index.js";
import { esquemaContacto, esquemaEstadoUsuario, esquemaLogin, esquemaPerfil, esquemaRegistro } from "../utils/esquemas.js";

const r = Router();
const limiteLogin = rateLimit({ windowMs: 15 * 60_000, limit: 20, message: { error: "Demasiados intentos. Espera 15 minutos." } });
const limiteFicha = rateLimit({ windowMs: 60_000, limit: 30, message: { error: "Demasiadas consultas. Espera un minuto." } });

r.get("/salud", (_req, res) => res.json({ ok: true }));

r.post("/auth/registro", limiteLogin, validar(esquemaRegistro), AuthController.registrar);
r.post("/auth/login", limiteLogin, validar(esquemaLogin), AuthController.login);
r.get("/auth/yo", requiereSesion, AuthController.yo);

r.get("/perfil", requiereSesion, PerfilController.obtener);
r.put("/perfil", requiereSesion, validar(esquemaPerfil), PerfilController.guardar);

r.get("/contactos", requiereSesion, ContactoController.listar);
r.post("/contactos", requiereSesion, validar(esquemaContacto), ContactoController.crear);
r.put("/contactos/:id", requiereSesion, validar(esquemaContacto), ContactoController.actualizar);
r.delete("/contactos/:id", requiereSesion, ContactoController.eliminar);

r.get("/credencial", requiereSesion, CredencialController.obtener);
r.post("/credencial/regenerar", requiereSesion, CredencialController.regenerar);
r.get("/ficha/:token", limiteFicha, CredencialController.ficha); // pública, sin sesión

r.get("/admin/usuarios", requiereSesion, requiereAdmin, AdminController.usuarios);
r.patch("/admin/usuarios/:id", requiereSesion, requiereAdmin, validar(esquemaEstadoUsuario), AdminController.estado);
r.get("/admin/accesos", requiereSesion, requiereAdmin, AdminController.accesos);

export default r;
