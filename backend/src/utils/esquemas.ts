// Esquemas de validación (Zod): replican las restricciones CHECK de la base de datos.
import { z } from "zod";

const telefono = z.string().trim().regex(/^\+1(809|829|849)[0-9]{7}$/, "Formato: +1809, +1829 o +1849 seguido de 7 dígitos.");
const texto = (max: number) => z.string().trim().min(1, "Este campo es obligatorio.").max(max);
const opcional = (max: number) => z.string().trim().max(max).optional().nullable().transform((v) => (v ? v : null));

export const esquemaRegistro = z.object({
  cedula: z.string().regex(/^[0-9]{11}$/, "La cédula debe tener 11 dígitos."),
  nombre: texto(60),
  apellido: texto(60),
  correo: z.string().trim().toLowerCase().email("Correo inválido.").max(120),
  telefono,
  contrasena: z
    .string()
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).{8,}$/, "Mínimo 8 caracteres con mayúscula, minúscula, número y símbolo."),
});

export const esquemaLogin = z.object({
  correo: z.string().trim().toLowerCase().email("Correo inválido."),
  contrasena: z.string().min(1, "Escribe tu contraseña."),
});

export const esquemaPerfil = z
  .object({
    tipoSangre: z.enum(["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]),
    fechaNacimiento: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((v) => v <= new Date().toISOString().slice(0, 10), "La fecha no puede ser futura."),
    sexo: z.enum(["M", "F", "O"]),
    sinAlergias: z.boolean(),
    ars: opcional(60),
    numeroAfiliado: opcional(30),
    medicoTratante: opcional(100),
    telefonoMedico: telefono.optional().nullable().or(z.literal("")).transform((v) => (v ? v : null)),
    donanteOrganos: z.boolean(),
    notasEmergencia: opcional(500),
    mostrarArs: z.boolean(),
    mostrarMedico: z.boolean(),
    alergias: z
      .array(z.object({
        sustancia: texto(80),
        tipo: z.enum(["medicamento", "alimento", "ambiental", "otro"]).default("otro"),
        severidad: z.enum(["leve", "moderada", "severa"]),
        reaccion: opcional(150),
        visibleEnFicha: z.boolean().default(true),
      }))
      .max(30),
    condiciones: z
      .array(z.object({
        nombre: texto(100),
        codigoCie10: z.string().trim().toUpperCase().regex(/^[A-Z][0-9]{2}(\.[0-9]{1,3})?$/, "Código CIE-10 inválido.").optional().nullable().or(z.literal("")).transform((v) => (v ? v : null)),
        visibleEnFicha: z.boolean().default(true),
      }))
      .max(30),
    medicamentos: z
      .array(z.object({ nombre: texto(100), dosis: texto(40), frecuencia: texto(40), visibleEnFicha: z.boolean().default(true) }))
      .max(30),
  })
  .refine((p) => p.sinAlergias || p.alergias.length > 0, { message: "Registra al menos una alergia o marca «Sin alergias conocidas».", path: ["alergias"] })
  .refine((p) => !(p.sinAlergias && p.alergias.length > 0), { message: "Marcaste «Sin alergias» pero hay alergias registradas.", path: ["alergias"] });

export const esquemaContacto = z.object({
  nombre: texto(100),
  parentesco: texto(30),
  telefono,
  prioridad: z.coerce.number().int().min(1).max(5),
});

export const esquemaEstadoUsuario = z.object({ activo: z.boolean() });

export type DatosPerfil = z.infer<typeof esquemaPerfil>;
export type DatosContacto = z.infer<typeof esquemaContacto>;
