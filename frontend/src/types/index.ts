// Tipos que reflejan las tablas de la base de datos (ver database/medicalert_db.sql)

export type TipoSangre = "A+" | "A-" | "B+" | "B-" | "AB+" | "AB-" | "O+" | "O-";
export const TIPOS_SANGRE: TipoSangre[] = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

export interface Usuario {
  idUsuario: string;
  cedula: string;
  nombre: string;
  apellido: string;
  correo: string;
  telefono: string;
  rol: "titular" | "admin";
}

export interface Alergia {
  idAlergia: number;
  sustancia: string;
  tipo: "medicamento" | "alimento" | "ambiental" | "otro";
  severidad: "leve" | "moderada" | "severa";
  reaccion?: string;
  visibleEnFicha: boolean;
}

export interface CondicionCronica {
  idCondicion: number;
  nombre: string;
  codigoCie10?: string;
  visibleEnFicha: boolean;
}

export interface Medicamento {
  idMedicamento: number;
  nombre: string;
  dosis: string;
  frecuencia: string;
  visibleEnFicha: boolean;
}

export interface PerfilMedico {
  idPerfil: string;
  tipoSangre: TipoSangre;
  fechaNacimiento: string;
  sexo: "M" | "F" | "O";
  sinAlergias: boolean;
  ars?: string;
  numeroAfiliado?: string;
  medicoTratante?: string;
  telefonoMedico?: string;
  donanteOrganos: boolean;
  notasEmergencia?: string;
  mostrarArs: boolean;
  mostrarMedico: boolean;
  alergias: Alergia[];
  condiciones: CondicionCronica[];
  medicamentos: Medicamento[];
}

export interface ContactoEmergencia {
  idContacto: number;
  nombre: string;
  parentesco: string;
  telefono: string;
  prioridad: number; // 1 a 5, única por usuario
}

export interface TokenQr {
  idToken: number;
  token: string;
  activo: boolean;
  fechaCreacion: string;
}

export interface AccesoQr {
  idAcceso: number;
  fechaHora: string;
  agente: string;
}

export interface FichaPublica {
  nombre: string;
  tipoSangre: TipoSangre;
  sinAlergias: boolean;
  alergias: { sustancia: string; severidad: Alergia["severidad"]; reaccion?: string | null }[];
  condiciones: string[];
  medicamentos: { nombre: string; dosis: string; frecuencia: string }[];
  ars: string | null;
  medico: { nombre: string; telefono: string | null } | null;
  donanteOrganos: boolean;
  contactoPrincipal: { nombre: string; parentesco: string; telefono: string } | null;
}

export interface UsuarioAdmin {
  idUsuario: string;
  nombre: string;
  correo: string;
  rol: "titular" | "admin";
  activo: boolean;
  tienePerfil: boolean;
  contactos: number;
}
