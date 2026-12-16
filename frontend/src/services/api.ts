// Cliente de la API REST. Convierte las filas de la base de datos (snake_case) a los tipos del frontend.
import type { AccesoQr, ContactoEmergencia, FichaPublica, PerfilMedico, TokenQr, Usuario, UsuarioAdmin } from "../types";

const BASE = import.meta.env.VITE_API_URL ?? "/api";
const CLAVE_SESION = "medicalert.sesion";

export class ErrorApi extends Error {
  constructor(public estado: number, mensaje: string, public campos: { campo: string; mensaje: string }[] = []) {
    super(mensaje);
  }
}

export function sesionGuardada(): { token: string; usuario: Usuario } | null {
  try {
    const s = localStorage.getItem(CLAVE_SESION);
    return s ? JSON.parse(s) : null;
  } catch {
    return null;
  }
}
export function guardarSesion(s: { token: string; usuario: Usuario } | null) {
  try {
    if (s) localStorage.setItem(CLAVE_SESION, JSON.stringify(s));
    else localStorage.removeItem(CLAVE_SESION);
  } catch {
    /* almacenamiento no disponible: la sesión dura hasta cerrar la pestaña */
  }
}

async function pedir<T>(metodo: string, ruta: string, cuerpo?: unknown): Promise<T> {
  const token = sesionGuardada()?.token;
  let r: Response;
  try {
    r = await fetch(BASE + ruta, {
      method: metodo,
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
    });
  } catch {
    throw new ErrorApi(0, "No hay conexión con el servidor. Revisa tu Internet e intenta de nuevo.");
  }
  if (r.status === 204) return undefined as T;
  const datos = await r.json().catch(() => ({}));
  if (!r.ok) {
    if (r.status === 401 && token) {
      guardarSesion(null);
      window.dispatchEvent(new Event("medicalert:sesion-expirada"));
    }
    throw new ErrorApi(r.status, datos.error ?? "Ocurrió un error.", datos.campos ?? []);
  }
  return datos as T;
}

// ---------- conversiones ----------
type Fila = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const aContacto = (c: Fila): ContactoEmergencia => ({ idContacto: c.id_contacto, nombre: c.nombre, parentesco: c.parentesco, telefono: c.telefono, prioridad: c.prioridad });
const aPerfil = (p: Fila): PerfilMedico => ({
  idPerfil: p.id_perfil,
  tipoSangre: p.tipo_sangre,
  fechaNacimiento: p.fecha_nacimiento,
  sexo: p.sexo,
  sinAlergias: p.sin_alergias,
  ars: p.ars ?? "",
  numeroAfiliado: p.numero_afiliado ?? "",
  medicoTratante: p.medico_tratante ?? "",
  telefonoMedico: p.telefono_medico ?? "",
  donanteOrganos: p.donante_organos,
  notasEmergencia: p.notas_emergencia ?? "",
  mostrarArs: p.mostrar_ars,
  mostrarMedico: p.mostrar_medico,
  alergias: p.alergias.map((a: Fila) => ({ idAlergia: a.id_alergia, sustancia: a.sustancia, tipo: a.tipo, severidad: a.severidad, reaccion: a.reaccion ?? "", visibleEnFicha: a.visible_en_ficha })),
  condiciones: p.condiciones.map((c: Fila) => ({ idCondicion: c.id_condicion, nombre: c.nombre, codigoCie10: c.codigo_cie10 ?? "", visibleEnFicha: c.visible_en_ficha })),
  medicamentos: p.medicamentos.map((m: Fila) => ({ idMedicamento: m.id_medicamento, nombre: m.nombre, dosis: m.dosis, frecuencia: m.frecuencia, visibleEnFicha: m.visible_en_ficha })),
});
const fecha = (v: string) => new Date(v).toLocaleString("es-DO", { dateStyle: "medium", timeStyle: "short" });
const dispositivo = (ua: string | null) =>
  !ua ? "Desconocido" : /iPhone|iPad/.test(ua) ? "iPhone / iPad" : /Android/.test(ua) ? "Android" : /Windows/.test(ua) ? "Windows" : /Mac/.test(ua) ? "Mac" : "Otro";

// ---------- endpoints ----------
export const api = {
  async login(correo: string, contrasena: string) {
    const s = await pedir<{ token: string; usuario: Usuario }>("POST", "/auth/login", { correo, contrasena });
    guardarSesion(s);
    return s;
  },
  async registrar(datos: { cedula: string; nombre: string; apellido: string; correo: string; telefono: string; contrasena: string }) {
    const s = await pedir<{ token: string; usuario: Usuario }>("POST", "/auth/registro", datos);
    guardarSesion(s);
    return s;
  },
  yo: () => pedir<Usuario>("GET", "/auth/yo"),
  async perfil(): Promise<PerfilMedico | null> {
    const p = await pedir<Fila | null>("GET", "/perfil");
    return p ? aPerfil(p) : null;
  },
  async guardarPerfil(p: PerfilMedico): Promise<PerfilMedico> {
    const { idPerfil: _id, ...resto } = p; // eslint-disable-line @typescript-eslint/no-unused-vars
    return aPerfil(await pedir<Fila>("PUT", "/perfil", resto));
  },
  contactos: async () => (await pedir<Fila[]>("GET", "/contactos")).map(aContacto),
  crearContacto: async (c: Omit<ContactoEmergencia, "idContacto">) => aContacto(await pedir<Fila>("POST", "/contactos", c)),
  editarContacto: async (c: ContactoEmergencia) =>
    aContacto(await pedir<Fila>("PUT", `/contactos/${c.idContacto}`, { nombre: c.nombre, parentesco: c.parentesco, telefono: c.telefono, prioridad: c.prioridad })),
  eliminarContacto: (id: number) => pedir<void>("DELETE", `/contactos/${id}`),
  async credencial(regenerar = false): Promise<{ token: TokenQr | null; accesos: AccesoQr[] }> {
    const r = await pedir<{ token: Fila | null; accesos: Fila[] }>(regenerar ? "POST" : "GET", regenerar ? "/credencial/regenerar" : "/credencial");
    return {
      token: r.token ? { idToken: r.token.id_token, token: r.token.token, activo: true, fechaCreacion: fecha(r.token.fecha_creacion) } : null,
      accesos: r.accesos.map((a) => ({ idAcceso: a.id_acceso, fechaHora: fecha(a.fecha_hora), agente: dispositivo(a.agente_usuario) })),
    };
  },
  ficha: (token: string) => pedir<FichaPublica>("GET", `/ficha/${encodeURIComponent(token)}`),
  async adminUsuarios(): Promise<UsuarioAdmin[]> {
    const r = await pedir<Fila[]>("GET", "/admin/usuarios");
    return r.map((u) => ({ idUsuario: u.id_usuario, nombre: `${u.nombre} ${u.apellido}`, correo: u.correo, rol: u.rol, activo: u.activo, tienePerfil: u.tiene_perfil, contactos: u.contactos }));
  },
  adminEstado: (id: string, activo: boolean) => pedir("PATCH", `/admin/usuarios/${id}`, { activo }),
  async adminAccesos() {
    const r = await pedir<Fila[]>("GET", "/admin/accesos");
    return r.map((a) => ({ idAcceso: a.id_acceso as number, fechaHora: fecha(a.fecha_hora), titular: a.titular as string, agente: dispositivo(a.agente_usuario), ip: (a.ip ?? "—") as string }));
  },
};
