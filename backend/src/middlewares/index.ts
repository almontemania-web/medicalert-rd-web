// Middlewares: autenticación JWT, roles, validación con Zod y manejo de errores.
import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { ZodError, type ZodTypeAny } from "zod";
import { config } from "../utils/config.js";
import { ErrorApp, traducirErrorBD } from "../utils/errores.js";

export interface Sesion {
  idUsuario: string;
  rol: "titular" | "admin";
}

declare module "express-serve-static-core" {
  interface Request {
    sesion?: Sesion;
  }
}

export function requiereSesion(req: Request, _res: Response, next: NextFunction) {
  const cabecera = req.headers.authorization ?? "";
  const token = cabecera.startsWith("Bearer ") ? cabecera.slice(7) : "";
  try {
    req.sesion = jwt.verify(token, config.jwtSecret) as Sesion;
    next();
  } catch {
    next(new ErrorApp(401, "Tu sesión expiró. Inicia sesión de nuevo."));
  }
}

export function requiereAdmin(req: Request, _res: Response, next: NextFunction) {
  if (req.sesion?.rol !== "admin") return next(new ErrorApp(403, "Solo un administrador puede hacer esto."));
  next();
}

/** Valida y limpia el cuerpo de la petición con un esquema de Zod. */
export function validar(esquema: ZodTypeAny) {
  return (req: Request, _res: Response, next: NextFunction) => {
    try {
      req.body = esquema.parse(req.body);
      next();
    } catch (e) {
      next(e);
    }
  };
}

export function manejarErrores(e: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (e instanceof ZodError) {
    return res.status(400).json({ error: "Datos inválidos.", campos: e.issues.map((i) => ({ campo: i.path.join("."), mensaje: i.message })) });
  }
  const bd = traducirErrorBD(e);
  if (bd) return res.status(bd.estado).json({ error: bd.message });
  if (e instanceof ErrorApp) return res.status(e.estado).json({ error: e.message });
  console.error(e);
  res.status(500).json({ error: "Ocurrió un error inesperado. Intenta de nuevo." });
}
