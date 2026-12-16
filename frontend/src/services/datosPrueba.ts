// Datos de prueba equivalentes a los INSERT de database/medicalert_db.sql.
// En la Semana 5 estos datos se reemplazan por llamadas a la API REST.
import type { AccesoQr, ContactoEmergencia, PerfilMedico, TokenQr, Usuario } from "../types";

export const usuarioPrueba: Usuario = {
  idUsuario: "11111111-1111-4111-8111-111111111111",
  cedula: "00100000001",
  nombre: "María",
  apellido: "Rodríguez",
  correo: "maria.rodriguez@ejemplo.com",
  telefono: "+18095550101",
  rol: "titular",
};

export const perfilPrueba: PerfilMedico = {
  idPerfil: "aaaaaaaa-0000-4000-8000-000000000001",
  tipoSangre: "O+",
  fechaNacimiento: "1958-04-12",
  sexo: "F",
  sinAlergias: false,
  ars: "SeNaSa",
  medicoTratante: "Dr. Luis Fernández",
  telefonoMedico: "+18095550201",
  donanteOrganos: true,
  mostrarArs: true,
  mostrarMedico: true,
  alergias: [
    { idAlergia: 1, sustancia: "Penicilina", tipo: "medicamento", severidad: "severa", reaccion: "Anafilaxia", visibleEnFicha: true },
    { idAlergia: 2, sustancia: "Mariscos", tipo: "alimento", severidad: "moderada", reaccion: "Urticaria e hinchazón", visibleEnFicha: true },
  ],
  condiciones: [
    { idCondicion: 1, nombre: "Diabetes mellitus tipo 2", codigoCie10: "E11", visibleEnFicha: true },
    { idCondicion: 2, nombre: "Hipertensión arterial", codigoCie10: "I10", visibleEnFicha: true },
  ],
  medicamentos: [
    { idMedicamento: 1, nombre: "Insulina glargina", dosis: "20 UI", frecuencia: "Cada noche", visibleEnFicha: true },
    { idMedicamento: 2, nombre: "Losartán", dosis: "50 mg", frecuencia: "Cada 24 horas", visibleEnFicha: true },
  ],
};

export const contactosPrueba: ContactoEmergencia[] = [
  { idContacto: 1, nombre: "Pedro Rodríguez", parentesco: "Hijo", telefono: "+18095550301", prioridad: 1 },
  { idContacto: 2, nombre: "Laura Rodríguez", parentesco: "Hija", telefono: "+18295550302", prioridad: 2 },
];

export const tokenPrueba: TokenQr = {
  idToken: 2,
  token: "7f3c9a2e5b8d41f6a0c3e9b7d2f5a8c1e4b7d0a3f6c9e2b5d8a1f4c7e0b3d6a9",
  activo: true,
  fechaCreacion: "2026-11-15",
};

export const accesosPrueba: AccesoQr[] = [
  { idAcceso: 1, fechaHora: "2026-12-10 14:32", agente: "Android 14" },
  { idAcceso: 2, fechaHora: "2026-12-14 09:05", agente: "iPhone iOS 17.5" },
];
