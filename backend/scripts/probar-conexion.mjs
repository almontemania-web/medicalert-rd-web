// Prueba la conexión a la base de datos desde el entorno de desarrollo.
// Uso: npm run db:probar   (requiere DATABASE_URL en backend/.env)
import pg from "pg";

const cliente = new pg.Client({ connectionString: process.env.DATABASE_URL });
await cliente.connect();
const { rows: [info] } = await cliente.query("SELECT current_database() AS base, version() AS version");
console.log(`✔ Conectado a la base de datos "${info.base}"`);
console.log(`  ${info.version.split(",")[0]}`);
const { rows } = await cliente.query(`
  SELECT relname AS tabla, n_live_tup AS registros
  FROM pg_stat_user_tables ORDER BY relname`);
console.table(rows.map((r) => ({ tabla: r.tabla, registros: Number(r.registros) })));
const { rows: ficha } = await cliente.query(`
  SELECT u.nombre || ' ' || u.apellido AS paciente, p.tipo_sangre
  FROM tokens_qr t JOIN usuarios u USING (id_usuario) JOIN perfiles_medicos p USING (id_usuario)
  WHERE t.activo ORDER BY paciente`);
console.log("Fichas de emergencia activas:");
console.table(ficha);
await cliente.end();
