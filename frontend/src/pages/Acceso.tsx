// Pantallas de acceso: inicio de sesión y registro (HU-01, HU-02).
import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Boton, CampoTexto } from "../components";
import { useAppData } from "../hooks/useAppData";
import { normalizarTelefono, reglas } from "../services/validaciones";

export function Login() {
  const { iniciarSesion } = useAppData();
  const navigate = useNavigate();
  const [correo, setCorreo] = useState("maria.rodriguez@ejemplo.com");
  const [clave, setClave] = useState("");
  const [errores, setErrores] = useState<Record<string, string>>({});

  function enviar(e: FormEvent) {
    e.preventDefault();
    const err = { correo: reglas.correo(correo), clave: reglas.requerido(clave) };
    setErrores(err);
    if (Object.values(err).some(Boolean)) return;
    iniciarSesion(correo);
    navigate("/panel");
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
        <CampoTexto etiqueta="Correo electrónico" type="email" required value={correo} onChange={(e) => setCorreo(e.target.value)} error={errores.correo} />
        <CampoTexto etiqueta="Contraseña" type="password" required value={clave} onChange={(e) => setClave(e.target.value)} error={errores.clave} />
        <Boton type="submit">Entrar</Boton>
        <p className="centro">
          ¿No tienes cuenta? <Link to="/registro">Regístrate</Link>
        </p>
      </form>
      <p className="nota-demo">Prototipo de la Semana 4 · datos de prueba</p>
    </div>
  );
}

export function Registro() {
  const { iniciarSesion } = useAppData();
  const navigate = useNavigate();
  const [f, setF] = useState({ cedula: "", nombre: "", apellido: "", correo: "", telefono: "", clave: "", terminos: false });
  const [errores, setErrores] = useState<Record<string, string>>({});
  const cambiar = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });

  function enviar(e: FormEvent) {
    e.preventDefault();
    const telefono = normalizarTelefono(f.telefono);
    const err = {
      cedula: reglas.cedula(f.cedula),
      nombre: reglas.requerido(f.nombre),
      apellido: reglas.requerido(f.apellido),
      correo: reglas.correo(f.correo),
      telefono: reglas.telefono(telefono),
      clave: reglas.contrasena(f.clave),
      terminos: f.terminos ? "" : "Debes aceptar la política de privacidad (Ley 172-13).",
    };
    setErrores(err);
    if (Object.values(err).some(Boolean)) return;
    iniciarSesion(f.correo);
    navigate("/perfil/editar");
  }

  return (
    <div className="acceso">
      <form className="card" onSubmit={enviar} noValidate>
        <h2>Crear cuenta</h2>
        <CampoTexto etiqueta="Cédula" inputMode="numeric" maxLength={11} required value={f.cedula} onChange={cambiar("cedula")} error={errores.cedula} ayuda="11 dígitos, sin guiones" />
        <div className="fila">
          <CampoTexto etiqueta="Nombre" required value={f.nombre} onChange={cambiar("nombre")} error={errores.nombre} />
          <CampoTexto etiqueta="Apellido" required value={f.apellido} onChange={cambiar("apellido")} error={errores.apellido} />
        </div>
        <CampoTexto etiqueta="Correo electrónico" type="email" required value={f.correo} onChange={cambiar("correo")} error={errores.correo} />
        <CampoTexto etiqueta="Teléfono" type="tel" required value={f.telefono} onChange={cambiar("telefono")} error={errores.telefono} ayuda="Ej.: 809-555-0101" />
        <CampoTexto etiqueta="Contraseña" type="password" required value={f.clave} onChange={cambiar("clave")} error={errores.clave} />
        <label className="check">
          <input type="checkbox" checked={f.terminos} onChange={(e) => setF({ ...f, terminos: e.target.checked })} />
          Acepto la política de privacidad y el tratamiento de mis datos de salud.
        </label>
        {errores.terminos && <small className="error">{errores.terminos}</small>}
        <Boton type="submit">Crear cuenta</Boton>
        <p className="centro">
          ¿Ya tienes cuenta? <Link to="/">Inicia sesión</Link>
        </p>
      </form>
    </div>
  );
}
