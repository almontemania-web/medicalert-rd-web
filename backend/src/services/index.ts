// Lógica de negocio: reglas que no dependen de HTTP ni de SQL.
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { Accesos, Contactos, Perfiles, Tokens, Usuarios } from "../models/index.js";
import { config } from "../utils/config.js";
import { transaccion } from "../utils/db.js";
import { ErrorApp } from "../utils/errores.js";
import type { DatosContacto, DatosPerfil } from "../utils/esquemas.js";

type FilaUsuario = { id_usuario: string; nombre: string; apellido: string; correo: string; telefono: string; cedula: string; rol: "titular" | "admin" };

function sesionDe(u: FilaUsuario) {
  const token = jwt.sign({ idUsuario: u.id_usuario, rol: u.rol }, config.jwtSecret, { expiresIn: config.jwtExpira });
  return { token, usuario: { idUsuario: u.id_usuario, nombre: u.nombre, apellido: u.apellido, correo: u.correo, telefono: u.telefono, cedula: u.cedula, rol: u.rol } };
}

export const AuthService = {
  async registrar(d: { cedula: string; nombre: string; apellido: string; correo: string; telefono: string; contrasena: string }) {
    const hash = await bcrypt.hash(d.contrasena, 10);
    const r = await Usuarios.crear({ ...d, hash });
    return sesionDe(r.rows[0] as FilaUsuario);
  },
  async iniciarSesion(correo: string, contrasena: string) {
    const u = (await Usuarios.porCorreo(correo)).rows[0];
    // Mismo mensaje si el correo no existe o la contraseña es incorrecta: no revela qué cuentas existen.
    if (!u || !(await bcrypt.compare(contrasena, u.contrasena_hash))) throw new ErrorApp(401, "Correo o contraseña incorrectos.");
    if (!u.activo) throw new ErrorApp(403, "Tu cuenta está desactivada. Contacta al administrador.");
    return sesionDe(u);
  },
  async yo(idUsuario: string) {
    const u = (await Usuarios.porId(idUsuario)).rows[0];
    if (!u || !u.activo) throw new ErrorApp(401, "Tu sesión ya no es válida.");
    return { idUsuario: u.id_usuario, nombre: u.nombre, apellido: u.apellido, correo: u.correo, telefono: u.telefono, cedula: u.cedula, rol: u.rol };
  },
};

export const PerfilService = {
  obtener: (idUsuario: string) => Perfiles.obtener(idUsuario),
  async guardar(idUsuario: string, d: DatosPerfil) {
    await transaccion(async (cli) => {
      await Perfiles.guardar(cli, idUsuario, d);
      // Al completar el perfil por primera vez se emite la credencial QR.
      const t = await cli.query(`SELECT 1 FROM tokens_qr WHERE id_usuario=$1 AND activo`, [idUsuario]);
      if (!t.rowCount) await Tokens.crear(cli, idUsuario);
    });
    return Perfiles.obtener(idUsuario);
  },
};

export const ContactoService = {
  listar: async (idUsuario: string) => (await Contactos.listar(idUsuario)).rows,
  async crear(idUsuario: string, c: DatosContacto) {
    const { n } = (await Contactos.contar(idUsuario)).rows[0];
    if (n >= 5) throw new ErrorApp(409, "Ya tienes 5 contactos, que es el máximo.");
    return (await Contactos.crear(idUsuario, c)).rows[0];
  },
  async actualizar(idUsuario: string, id: number, c: DatosContacto) {
    const r = await Contactos.actualizar(idUsuario, id, c);
    if (!r.rowCount) throw new ErrorApp(404, "Contacto no encontrado.");
    return r.rows[0];
  },
  async eliminar(idUsuario: string, id: number) {
    const r = await Contactos.eliminar(idUsuario, id);
    if (!r.rowCount) throw new ErrorApp(404, "Contacto no encontrado.");
  },
};

export const CredencialService = {
  async obtener(idUsuario: string) {
    const t = (await Tokens.activo(idUsuario)).rows[0] ?? null;
    const accesos = (await Accesos.delUsuario(idUsuario)).rows;
    return { token: t, accesos };
  },
  async regenerar(idUsuario: string) {
    const perfil = await Perfiles.obtener(idUsuario);
    if (!perfil) throw new ErrorApp(409, "Completa tu perfil médico antes de generar la credencial.");
    await transaccion(async (cli) => {
      await Tokens.revocar(cli, idUsuario);
      await Tokens.crear(cli, idUsuario);
    });
    return CredencialService.obtener(idUsuario);
  },
  /** Ficha pública: solo los datos marcados como visibles. Registra el acceso en la bitácora. */
  async fichaPublica(token: string, ip: string | null, agente: string | null) {
    if (!/^[0-9a-f]{64}$/.test(token)) throw new ErrorApp(404, "Credencial inválida o revocada.");
    const t = (await Tokens.buscarActivo(token)).rows[0];
    if (!t) throw new ErrorApp(404, "Credencial inválida o revocada.");
    const [u, p, contactos] = await Promise.all([Usuarios.porId(t.id_usuario), Perfiles.obtener(t.id_usuario), Contactos.listar(t.id_usuario)]);
    if (!p) throw new ErrorApp(404, "Credencial inválida o revocada.");
    await Accesos.registrar(t.id_token, ip, agente);
    const principal = contactos.rows[0];
    return {
      nombre: `${u.rows[0].nombre} ${u.rows[0].apellido}`,
      tipoSangre: p.tipo_sangre,
      sinAlergias: p.sin_alergias,
      alergias: p.alergias.filter((a: { visible_en_ficha: boolean }) => a.visible_en_ficha).map((a: Record<string, unknown>) => ({ sustancia: a.sustancia, severidad: a.severidad, reaccion: a.reaccion })),
      condiciones: p.condiciones.filter((c: { visible_en_ficha: boolean }) => c.visible_en_ficha).map((c: Record<string, unknown>) => c.nombre),
      medicamentos: p.medicamentos.filter((m: { visible_en_ficha: boolean }) => m.visible_en_ficha).map((m: Record<string, unknown>) => ({ nombre: m.nombre, dosis: m.dosis, frecuencia: m.frecuencia })),
      ars: p.mostrar_ars ? p.ars : null,
      medico: p.mostrar_medico && p.medico_tratante ? { nombre: p.medico_tratante, telefono: p.telefono_medico } : null,
      donanteOrganos: p.donante_organos,
      contactoPrincipal: principal ? { nombre: principal.nombre, parentesco: principal.parentesco, telefono: principal.telefono } : null,
    };
  },
};

export const AdminService = {
  usuarios: async () => (await Usuarios.listar()).rows,
  async cambiarEstado(id: string, activo: boolean) {
    const r = await Usuarios.cambiarEstado(id, activo);
    if (!r.rowCount) throw new ErrorApp(404, "Usuario no encontrado o es administrador.");
    return r.rows[0];
  },
  accesos: async () => (await Accesos.todos()).rows,
};
