// Acceso a datos: todas las consultas SQL del sistema (consultas parametrizadas).
import type pg from "pg";
import { config } from "../utils/config.js";
import { query } from "../utils/db.js";
import type { DatosContacto, DatosPerfil } from "../utils/esquemas.js";

const K = () => config.pgcryptoKey;

// ---------------------------- usuarios ----------------------------
export const Usuarios = {
  crear: (u: { cedula: string; nombre: string; apellido: string; correo: string; telefono: string; hash: string }) =>
    query(
      `INSERT INTO usuarios (cedula, nombre, apellido, correo, telefono, contrasena_hash)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING id_usuario, nombre, apellido, correo, telefono, cedula, rol`,
      [u.cedula, u.nombre, u.apellido, u.correo, u.telefono, u.hash],
    ),
  porCorreo: (correo: string) => query(`SELECT * FROM usuarios WHERE correo = $1`, [correo]),
  porId: (id: string) =>
    query(`SELECT id_usuario, cedula, nombre, apellido, correo, telefono, rol, activo FROM usuarios WHERE id_usuario = $1`, [id]),
  listar: () =>
    query(`SELECT u.id_usuario, u.nombre, u.apellido, u.correo, u.rol, u.activo, u.fecha_registro,
                  (p.id_perfil IS NOT NULL) AS tiene_perfil,
                  (SELECT count(*)::int FROM contactos_emergencia c WHERE c.id_usuario = u.id_usuario) AS contactos
           FROM usuarios u LEFT JOIN perfiles_medicos p USING (id_usuario) ORDER BY u.fecha_registro DESC`),
  cambiarEstado: (id: string, activo: boolean) =>
    query(`UPDATE usuarios SET activo = $2 WHERE id_usuario = $1 AND rol <> 'admin' RETURNING id_usuario, activo`, [id, activo]),
};

// ---------------------------- perfil médico ----------------------------
export const Perfiles = {
  obtener: async (idUsuario: string) => {
    const p = await query(
      `SELECT id_perfil, tipo_sangre, to_char(fecha_nacimiento,'YYYY-MM-DD') AS fecha_nacimiento, sexo, sin_alergias, ars,
              pgp_sym_decrypt(numero_afiliado, $2) AS numero_afiliado, medico_tratante, telefono_medico, donante_organos,
              pgp_sym_decrypt(notas_emergencia, $2) AS notas_emergencia, mostrar_ars, mostrar_medico, fecha_actualizacion
       FROM perfiles_medicos WHERE id_usuario = $1`,
      [idUsuario, K()],
    );
    if (!p.rows[0]) return null;
    const id = p.rows[0].id_perfil;
    const [a, c, m] = await Promise.all([
      query(`SELECT id_alergia, sustancia, tipo, severidad, reaccion, visible_en_ficha FROM alergias WHERE id_perfil=$1 ORDER BY id_alergia`, [id]),
      query(`SELECT id_condicion, nombre, codigo_cie10, visible_en_ficha FROM condiciones_cronicas WHERE id_perfil=$1 ORDER BY id_condicion`, [id]),
      query(`SELECT id_medicamento, nombre, dosis, frecuencia, visible_en_ficha FROM medicamentos WHERE id_perfil=$1 ORDER BY id_medicamento`, [id]),
    ]);
    return { ...p.rows[0], alergias: a.rows, condiciones: c.rows, medicamentos: m.rows };
  },

  /** Crea o actualiza el perfil y reemplaza sus alergias, condiciones y medicamentos (en una transacción). */
  guardar: async (cli: pg.PoolClient, idUsuario: string, d: DatosPerfil) => {
    const r = await cli.query(
      `INSERT INTO perfiles_medicos (id_usuario, tipo_sangre, fecha_nacimiento, sexo, sin_alergias, ars, numero_afiliado,
                                     medico_tratante, telefono_medico, donante_organos, notas_emergencia, mostrar_ars, mostrar_medico)
       VALUES ($1,$2,$3,$4,$5,$6, CASE WHEN $7::text IS NULL THEN NULL ELSE pgp_sym_encrypt($7, $14) END,
               $8,$9,$10, CASE WHEN $11::text IS NULL THEN NULL ELSE pgp_sym_encrypt($11, $14) END, $12,$13)
       ON CONFLICT (id_usuario) DO UPDATE SET
         tipo_sangre=EXCLUDED.tipo_sangre, fecha_nacimiento=EXCLUDED.fecha_nacimiento, sexo=EXCLUDED.sexo,
         sin_alergias=EXCLUDED.sin_alergias, ars=EXCLUDED.ars, numero_afiliado=EXCLUDED.numero_afiliado,
         medico_tratante=EXCLUDED.medico_tratante, telefono_medico=EXCLUDED.telefono_medico,
         donante_organos=EXCLUDED.donante_organos, notas_emergencia=EXCLUDED.notas_emergencia,
         mostrar_ars=EXCLUDED.mostrar_ars, mostrar_medico=EXCLUDED.mostrar_medico, fecha_actualizacion=now()
       RETURNING id_perfil`,
      [idUsuario, d.tipoSangre, d.fechaNacimiento, d.sexo, d.sinAlergias, d.ars, d.numeroAfiliado, d.medicoTratante,
       d.telefonoMedico, d.donanteOrganos, d.notasEmergencia, d.mostrarArs, d.mostrarMedico, K()],
    );
    const id = r.rows[0].id_perfil;
    await cli.query(`DELETE FROM alergias WHERE id_perfil=$1`, [id]);
    await cli.query(`DELETE FROM condiciones_cronicas WHERE id_perfil=$1`, [id]);
    await cli.query(`DELETE FROM medicamentos WHERE id_perfil=$1`, [id]);
    for (const a of d.alergias)
      await cli.query(`INSERT INTO alergias (id_perfil, sustancia, tipo, severidad, reaccion, visible_en_ficha) VALUES ($1,$2,$3,$4,$5,$6)`,
        [id, a.sustancia, a.tipo, a.severidad, a.reaccion, a.visibleEnFicha]);
    for (const c of d.condiciones)
      await cli.query(`INSERT INTO condiciones_cronicas (id_perfil, nombre, codigo_cie10, visible_en_ficha) VALUES ($1,$2,$3,$4)`,
        [id, c.nombre, c.codigoCie10, c.visibleEnFicha]);
    for (const m of d.medicamentos)
      await cli.query(`INSERT INTO medicamentos (id_perfil, nombre, dosis, frecuencia, visible_en_ficha) VALUES ($1,$2,$3,$4,$5)`,
        [id, m.nombre, m.dosis, m.frecuencia, m.visibleEnFicha]);
    return id;
  },
};

// ---------------------------- contactos ----------------------------
export const Contactos = {
  listar: (idUsuario: string) =>
    query(`SELECT id_contacto, nombre, parentesco, telefono, prioridad FROM contactos_emergencia WHERE id_usuario=$1 ORDER BY prioridad`, [idUsuario]),
  contar: (idUsuario: string) => query<{ n: number }>(`SELECT count(*)::int AS n FROM contactos_emergencia WHERE id_usuario=$1`, [idUsuario]),
  crear: (idUsuario: string, c: DatosContacto) =>
    query(`INSERT INTO contactos_emergencia (id_usuario, nombre, parentesco, telefono, prioridad) VALUES ($1,$2,$3,$4,$5)
           RETURNING id_contacto, nombre, parentesco, telefono, prioridad`, [idUsuario, c.nombre, c.parentesco, c.telefono, c.prioridad]),
  actualizar: (idUsuario: string, id: number, c: DatosContacto) =>
    query(`UPDATE contactos_emergencia SET nombre=$3, parentesco=$4, telefono=$5, prioridad=$6
           WHERE id_contacto=$2 AND id_usuario=$1 RETURNING id_contacto, nombre, parentesco, telefono, prioridad`,
      [idUsuario, id, c.nombre, c.parentesco, c.telefono, c.prioridad]),
  eliminar: (idUsuario: string, id: number) =>
    query(`DELETE FROM contactos_emergencia WHERE id_contacto=$2 AND id_usuario=$1`, [idUsuario, id]),
};

// ---------------------------- tokens QR y accesos ----------------------------
export const Tokens = {
  activo: (idUsuario: string) =>
    query(`SELECT id_token, token, fecha_creacion FROM tokens_qr WHERE id_usuario=$1 AND activo`, [idUsuario]),
  crear: (cli: pg.PoolClient, idUsuario: string) =>
    cli.query(`INSERT INTO tokens_qr (id_usuario) VALUES ($1) RETURNING id_token, token, fecha_creacion`, [idUsuario]),
  revocar: (cli: pg.PoolClient, idUsuario: string) =>
    cli.query(`UPDATE tokens_qr SET activo=false, fecha_revocacion=now() WHERE id_usuario=$1 AND activo`, [idUsuario]),
  buscarActivo: (token: string) =>
    query(`SELECT t.id_token, t.id_usuario FROM tokens_qr t JOIN usuarios u USING (id_usuario)
           WHERE t.token=$1 AND t.activo AND u.activo`, [token]),
};

export const Accesos = {
  registrar: (idToken: number, ip: string | null, agente: string | null) =>
    query(`INSERT INTO accesos_qr (id_token, ip_origen, agente_usuario) VALUES ($1, $2::inet, left($3, 255))`, [idToken, ip, agente]),
  delUsuario: (idUsuario: string, limite = 10) =>
    query(`SELECT a.id_acceso, a.fecha_hora, a.agente_usuario FROM accesos_qr a JOIN tokens_qr t USING (id_token)
           WHERE t.id_usuario=$1 ORDER BY a.fecha_hora DESC LIMIT $2`, [idUsuario, limite]),
  todos: (limite = 50) =>
    query(`SELECT a.id_acceso, a.fecha_hora, host(a.ip_origen) AS ip, a.agente_usuario, u.nombre || ' ' || u.apellido AS titular
           FROM accesos_qr a JOIN tokens_qr t USING (id_token) JOIN usuarios u USING (id_usuario)
           ORDER BY a.fecha_hora DESC LIMIT $1`, [limite]),
};
