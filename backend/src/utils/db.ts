// Conexión a PostgreSQL con un pool de conexiones y ayuda para transacciones.
import pg from "pg";
import { config } from "./config.js";

const ssl = /sslmode=require|neon\.tech/.test(config.databaseUrl) ? { rejectUnauthorized: false } : undefined;
export const pool = new pg.Pool({ connectionString: config.databaseUrl, ssl, max: 5 });

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function query<T extends pg.QueryResultRow = any>(sql: string, params: unknown[] = []) {
  return pool.query<T>(sql, params);
}

/** Ejecuta varias consultas en una transacción: si una falla, se deshacen todas. */
export async function transaccion<T>(fn: (cliente: pg.PoolClient) => Promise<T>): Promise<T> {
  const cliente = await pool.connect();
  try {
    await cliente.query("BEGIN");
    const r = await fn(cliente);
    await cliente.query("COMMIT");
    return r;
  } catch (e) {
    await cliente.query("ROLLBACK");
    throw e;
  } finally {
    cliente.release();
  }
}
