// Error de aplicación con código HTTP y mensaje para el usuario.
export class ErrorApp extends Error {
  constructor(public estado: number, mensaje: string) {
    super(mensaje);
  }
}

/** Traduce errores de restricciones de PostgreSQL a mensajes comprensibles. */
export function traducirErrorBD(e: unknown): ErrorApp | null {
  const err = e as { code?: string; constraint?: string };
  if (err.code === "23505") {
    const mapa: Record<string, string> = {
      usuarios_cedula_key: "Ya existe una cuenta con esa cédula.",
      usuarios_correo_key: "Ya existe una cuenta con ese correo.",
      contactos_emergencia_id_usuario_prioridad_key: "Ya tienes un contacto con esa prioridad.",
      alergias_id_perfil_sustancia_key: "Hay una alergia repetida.",
      condiciones_cronicas_id_perfil_nombre_key: "Hay una condición repetida.",
    };
    return new ErrorApp(409, mapa[err.constraint ?? ""] ?? "El registro ya existe.");
  }
  if (err.code === "23514") return new ErrorApp(400, "Algún dato no cumple las reglas de la base de datos.");
  return null;
}
