// Controladores: reciben la petición HTTP, llaman al servicio y devuelven la respuesta.
import type { NextFunction, Request, Response } from "express";
import { AdminService, AuthService, ContactoService, CredencialService, PerfilService } from "../services/index.js";

type H = (req: Request, res: Response) => Promise<unknown>;
const h = (fn: H) => (req: Request, res: Response, next: NextFunction) => fn(req, res).catch(next);
const yo = (req: Request) => req.sesion!.idUsuario;

export const AuthController = {
  registrar: h(async (req, res) => res.status(201).json(await AuthService.registrar(req.body))),
  login: h(async (req, res) => res.json(await AuthService.iniciarSesion(req.body.correo, req.body.contrasena))),
  yo: h(async (req, res) => res.json(await AuthService.yo(yo(req)))),
};

export const PerfilController = {
  obtener: h(async (req, res) => res.json(await PerfilService.obtener(yo(req)))),
  guardar: h(async (req, res) => res.json(await PerfilService.guardar(yo(req), req.body))),
};

export const ContactoController = {
  listar: h(async (req, res) => res.json(await ContactoService.listar(yo(req)))),
  crear: h(async (req, res) => res.status(201).json(await ContactoService.crear(yo(req), req.body))),
  actualizar: h(async (req, res) => res.json(await ContactoService.actualizar(yo(req), Number(req.params.id), req.body))),
  eliminar: h(async (req, res) => {
    await ContactoService.eliminar(yo(req), Number(req.params.id));
    res.status(204).end();
  }),
};

export const CredencialController = {
  obtener: h(async (req, res) => res.json(await CredencialService.obtener(yo(req)))),
  regenerar: h(async (req, res) => res.json(await CredencialService.regenerar(yo(req)))),
  ficha: h(async (req, res) => res.json(await CredencialService.fichaPublica(req.params.token, req.ip ?? null, req.get("user-agent") ?? null))),
};

export const AdminController = {
  usuarios: h(async (_req, res) => res.json(await AdminService.usuarios())),
  estado: h(async (req, res) => res.json(await AdminService.cambiarEstado(req.params.id, req.body.activo))),
  accesos: h(async (_req, res) => res.json(await AdminService.accesos())),
};
