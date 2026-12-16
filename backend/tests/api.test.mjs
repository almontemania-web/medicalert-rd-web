// Pruebas de extremo a extremo de la API contra una base de datos real.
// Requiere: base de datos creada con database/medicalert_db.sql y `npm run build`.
// Ejecutar: npm test
import assert from "node:assert/strict";
import { after, before, test } from "node:test";

const { app } = await import("../dist/app.js");
const { pool } = await import("../dist/utils/db.js");

let base, servidor;
const sufijo = String(Date.now()).slice(-8);
const nuevo = {
  cedula: "900" + sufijo,
  nombre: "Prueba",
  apellido: "Automatizada",
  correo: `prueba${sufijo}@ejemplo.com`,
  telefono: "+18095551234",
  contrasena: "Clave#2026",
};
let token;

async function api(metodo, ruta, cuerpo, tk = token) {
  const r = await fetch(base + ruta, {
    method: metodo,
    headers: { "Content-Type": "application/json", ...(tk ? { Authorization: `Bearer ${tk}` } : {}) },
    body: cuerpo ? JSON.stringify(cuerpo) : undefined,
  });
  const texto = await r.text();
  return { estado: r.status, datos: texto ? JSON.parse(texto) : null };
}

before(async () => {
  servidor = app.listen(0);
  base = `http://127.0.0.1:${servidor.address().port}/api`;
});
after(async () => {
  await pool.query("DELETE FROM usuarios WHERE correo = $1", [nuevo.correo]);
  servidor.close();
  await pool.end();
});

test("registro rechaza datos inválidos", async () => {
  const r = await api("POST", "/auth/registro", { ...nuevo, cedula: "123", telefono: "555" });
  assert.equal(r.estado, 400);
  assert.ok(r.datos.campos.some((c) => c.campo === "cedula"));
});

test("registro crea la cuenta y devuelve un JWT", async () => {
  const r = await api("POST", "/auth/registro", nuevo);
  assert.equal(r.estado, 201);
  assert.ok(r.datos.token);
  token = r.datos.token;
});

test("no permite registrar la misma cédula dos veces", async () => {
  const r = await api("POST", "/auth/registro", { ...nuevo, correo: "otro" + nuevo.correo });
  assert.equal(r.estado, 409);
});

test("login con contraseña incorrecta devuelve 401", async () => {
  const r = await api("POST", "/auth/login", { correo: nuevo.correo, contrasena: "mala" }, null);
  assert.equal(r.estado, 401);
});

test("login correcto", async () => {
  const r = await api("POST", "/auth/login", { correo: nuevo.correo, contrasena: nuevo.contrasena }, null);
  assert.equal(r.estado, 200);
  token = r.datos.token;
});

test("rutas privadas exigen sesión", async () => {
  const r = await api("GET", "/perfil", null, null);
  assert.equal(r.estado, 401);
});

test("perfil: exige alergias o «sin alergias»", async () => {
  const r = await api("PUT", "/perfil", {
    tipoSangre: "O+", fechaNacimiento: "1990-01-01", sexo: "F", sinAlergias: false, donanteOrganos: false,
    mostrarArs: false, mostrarMedico: true, alergias: [], condiciones: [], medicamentos: [],
  });
  assert.equal(r.estado, 400);
});

test("perfil: guarda en la BD, cifra el afiliado y emite la credencial", async () => {
  const r = await api("PUT", "/perfil", {
    tipoSangre: "AB-", fechaNacimiento: "1990-01-01", sexo: "F", sinAlergias: false, ars: "SeNaSa", numeroAfiliado: "123456",
    medicoTratante: "Dra. Prueba", telefonoMedico: "+18295550000", donanteOrganos: true, mostrarArs: false, mostrarMedico: true,
    alergias: [{ sustancia: "Penicilina", severidad: "severa", tipo: "medicamento" }],
    condiciones: [{ nombre: "Asma", codigoCie10: "J45.9" }],
    medicamentos: [{ nombre: "Salbutamol", dosis: "2 puff", frecuencia: "Si hay crisis" }],
  });
  assert.equal(r.estado, 200);
  assert.equal(r.datos.tipo_sangre, "AB-");
  assert.equal(r.datos.numero_afiliado, "123456");
  const cifrado = await pool.query(
    "SELECT encode(numero_afiliado,'hex') AS h FROM perfiles_medicos p JOIN usuarios u USING (id_usuario) WHERE u.correo=$1", [nuevo.correo]);
  assert.ok(!cifrado.rows[0].h.includes(Buffer.from("123456").toString("hex")), "el número no debe guardarse en claro");
  const c = await api("GET", "/credencial");
  assert.match(c.datos.token.token, /^[0-9a-f]{64}$/);
});

test("contactos: CRUD completo y límite de 5", async () => {
  const creado = await api("POST", "/contactos", { nombre: "Contacto Uno", parentesco: "Madre", telefono: "+18095550001", prioridad: 1 });
  assert.equal(creado.estado, 201);
  const dup = await api("POST", "/contactos", { nombre: "Otro", parentesco: "Padre", telefono: "+18095550002", prioridad: 1 });
  assert.equal(dup.estado, 409);
  const editado = await api("PUT", `/contactos/${creado.datos.id_contacto}`, { nombre: "Contacto Editado", parentesco: "Madre", telefono: "+18095550001", prioridad: 1 });
  assert.equal(editado.datos.nombre, "Contacto Editado");
  for (let p = 2; p <= 5; p++) {
    assert.equal((await api("POST", "/contactos", { nombre: `C${p}`, parentesco: "Amigo", telefono: "+18095550009", prioridad: p })).estado, 201);
  }
  const sexto = await api("POST", "/contactos", { nombre: "Sexto", parentesco: "Amigo", telefono: "+18095550009", prioridad: 5 });
  assert.equal(sexto.estado, 409);
  assert.equal((await api("GET", "/contactos")).datos.length, 5);
  assert.equal((await api("DELETE", `/contactos/${creado.datos.id_contacto}`)).estado, 204);
  assert.equal((await api("GET", "/contactos")).datos.length, 4);
});

test("ficha pública: muestra solo lo visible y registra el acceso", async () => {
  const { datos } = await api("GET", "/credencial");
  const f = await api("GET", `/ficha/${datos.token.token}`, null, null);
  assert.equal(f.estado, 200);
  assert.equal(f.datos.tipoSangre, "AB-");
  assert.equal(f.datos.ars, null, "la ARS está oculta");
  assert.equal(f.datos.medico.nombre, "Dra. Prueba");
  const luego = await api("GET", "/credencial");
  assert.equal(luego.datos.accesos.length, 1);
});

test("regenerar el QR revoca el anterior", async () => {
  const antes = (await api("GET", "/credencial")).datos.token.token;
  await api("POST", "/credencial/regenerar");
  assert.equal((await api("GET", `/ficha/${antes}`, null, null)).estado, 404);
});

test("un titular no puede usar rutas de administrador", async () => {
  assert.equal((await api("GET", "/admin/usuarios")).estado, 403);
});

test("el administrador lista usuarios y puede desactivar una cuenta", async () => {
  const admin = await api("POST", "/auth/login", { correo: "admin@medicalert.do", contrasena: "Admin#2026" }, null);
  assert.equal(admin.estado, 200);
  const lista = await api("GET", "/admin/usuarios", null, admin.datos.token);
  const yo = lista.datos.find((u) => u.correo === nuevo.correo);
  assert.ok(yo);
  await api("PATCH", `/admin/usuarios/${yo.id_usuario}`, { activo: false }, admin.datos.token);
  assert.equal((await api("POST", "/auth/login", { correo: nuevo.correo, contrasena: nuevo.contrasena }, null)).estado, 403);
});
