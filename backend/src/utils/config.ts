// Configuración leída de variables de entorno (ver backend/.env.example)
function requerida(nombre: string): string {
  const v = process.env[nombre];
  if (!v) throw new Error(`Falta la variable de entorno ${nombre}. Copia backend/.env.example como backend/.env y complétala (ver README).`);
  return v;
}

export const config = {
  databaseUrl: requerida("DATABASE_URL"),
  jwtSecret: requerida("JWT_SECRET"),
  pgcryptoKey: requerida("PGCRYPTO_KEY"),
  port: Number(process.env.PORT ?? 4000),
  frontendUrl: process.env.FRONTEND_URL ?? "http://localhost:5173",
  jwtExpira: "8h",
};
