// Validaciones del frontend: replican las restricciones CHECK de la base de datos.

export const reglas = {
  cedula: (v: string) => (/^[0-9]{11}$/.test(v) ? "" : "La cédula debe tener 11 dígitos, sin guiones."),
  correo: (v: string) => (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v) ? "" : "Escribe un correo válido."),
  telefono: (v: string) =>
    /^\+1(809|829|849)[0-9]{7}$/.test(v) ? "" : "Formato: +1809, +1829 o +1849 seguido de 7 dígitos.",
  requerido: (v: string) => (v.trim() ? "" : "Este campo es obligatorio."),
  contrasena: (v: string) =>
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).{8,}$/.test(v)
      ? ""
      : "Mínimo 8 caracteres con mayúscula, minúscula, número y símbolo.",
  fechaPasada: (v: string) => (v && v <= new Date().toISOString().slice(0, 10) ? "" : "La fecha no puede ser futura."),
};

/** Convierte un número dominicano escrito con espacios o guiones al formato +1XXXXXXXXXX. */
export function normalizarTelefono(v: string): string {
  const digitos = v.replace(/\D/g, "");
  if (digitos.length === 10) return "+1" + digitos;
  if (digitos.length === 11 && digitos.startsWith("1")) return "+" + digitos;
  return v.trim();
}
