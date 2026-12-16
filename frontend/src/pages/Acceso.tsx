// Pantallas de acceso: inicio de sesión y registro (HU-01, HU-02).
import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Aviso, Boton, CampoTexto } from "../components";
import { useAppData } from "../hooks/useAppData";
import { ErrorApi } from "../services/api";
import { normalizarTelefono, reglas } from "../services/validaciones";

export function Login() {
  const { entrar } = useAppData();
  const navigate = useNavigate();
  const [correo, setCorreo] = useState("");
  const [clave, setClave] = useState("");
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [errorApi, setErrorApi] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    const err = { correo: reglas.correo(correo.trim()), clave: reglas.requerido(clave) };
    setErrores(err);
    setErrorApi("");
    if (Object.values(err).some(Boolean)) return;
    setEnviando(true);
    try {
      const u = await entrar(correo.trim(), clave);
      navigate(u.rol === "admin" ? "/admin" : "/panel");
    } catch (e) {
      setErrorApi((e as Error).message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="acceso">
      <div className="acceso-marca">
        <div className="logo-grande" aria-hidden>✚</div>
        <h1>MedicAlert RD</h1>
        <p>Tu información médica, lista para una emergencia.</p>
      </div>
      <form className="card" onSubmit={enviar} noValidate>
        <h2>Iniciar sesión</h2>
        <Aviso>{errorApi}</Aviso>
        <CampoTexto etiqueta="Correo electrónico" type="email" autoComplete="email" required value={correo} onChange={(e) => setCorreo(e.target.value)} error={errores.correo} />
        <CampoTexto etiqueta="Contraseña" type="password" autoComplete="current-password" required value={clave} onChange={(e) => setClave(e.target.value)} error={errores.clave} />
        <Boton type="submit" disabled={enviando}>{enviando ? "Entrando…" : "Entrar"}</Boton>
        <p className="centro">
          ¿No tienes cuenta? <Link to="/registro">Regístrate</Link>
        </p>
      </form>
      <p className="nota-demo">Versión beta 0.6 · Seminario de Proyecto II</p>
    </div>
  );
}

export function Registro() {
  const { registrar } = useAppData();
  const navigate = useNavigate();
  const [f, setF] = useState({ cedula: "", nombre: "", apellido: "", correo: "", telefono: "", clave: "", terminos: false });
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [errorApi, setErrorApi] = useState("");
  const [enviando, setEnviando] = useState(false);
  const cambiar = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });

  async function enviar(e: FormEvent) {
    e.preventDefault();
    const telefono = normalizarTelefono(f.telefono);
    const cedula = f.cedula.replace(/\D/g, "");
    const err = {
      cedula: reglas.cedula(cedula),
      nombre: reglas.requerido(f.nombre),
      apellido: reglas.requerido(f.apellido),
      correo: reglas.correo(f.correo.trim()),
      telefono: reglas.telefono(telefono),
      clave: reglas.contrasena(f.clave),
      terminos: f.terminos ? "" : "Debes aceptar la política de privacidad (Ley 172-13).",
    };
    setErrores(err);
    setErrorApi("");
    if (Object.values(err).some(Boolean)) return;
    setEnviando(true);
    try {
      await registrar({ cedula, nombre: f.nombre.trim(), apellido: f.apellido.trim(), correo: f.correo.trim(), telefono, contrasena: f.clave });
      navigate("/perfil/editar");
    } catch (e) {
      const ea = e as ErrorApi;
      setErrorApi(ea.message);
      if (ea.campos?.length) setErrores(Object.fromEntries(ea.campos.map((c) => [c.campo === "contrasena" ? "clave" : c.campo, c.mensaje])));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="acceso">
      <form className="card" onSubmit={enviar} noValidate>
        <h2>Crear cuenta</h2>
        <Aviso>{errorApi}</Aviso>
        <CampoTexto etiqueta="Cédula" inputMode="numeric" maxLength={13} required value={f.cedula} onChange={cambiar("cedula")} error={errores.cedula} ayuda="11 dígitos" />
        <div className="fila">
          <CampoTexto etiqueta="Nombre" required value={f.nombre} onChange={cambiar("nombre")} error={errores.nombre} />
          <CampoTexto etiqueta="Apellido" required value={f.apellido} onChange={cambiar("apellido")} error={errores.apellido} />
        </div>
        <CampoTexto etiqueta="Correo electrónico" type="email" autoComplete="email" required value={f.correo} onChange={cambiar("correo")} error={errores.correo} />
        <CampoTexto etiqueta="Teléfono" type="tel" required value={f.telefono} onChange={cambiar("telefono")} error={errores.telefono} ayuda="Ej.: 809-555-0101" />
        <CampoTexto etiqueta="Contraseña" type="password" autoComplete="new-password" required value={f.clave} onChange={cambiar("clave")} error={errores.clave} ayuda="Mínimo 8 caracteres con mayúscula, minúscula, número y símbolo" />
        <label className="check">
          <input type="checkbox" checked={f.terminos} onChange={(e) => setF({ ...f, terminos: e.target.checked })} />
          Acepto la política de privacidad y el tratamiento de mis datos de salud.
        </label>
        {errores.terminos && <small className="error">{errores.terminos}</small>}
        <Boton type="submit" disabled={enviando}>{enviando ? "Creando…" : "Crear cuenta"}</Boton>
        <p className="centro">
          ¿Ya tienes cuenta? <Link to="/">Inicia sesión</Link>
        </p>
      </form>
    </div>
  );
}
