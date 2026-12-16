// Perfil médico: detalle (HU-03) y formulario de edición (HU-03, HU-04, HU-11).
import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Aviso, Boton, CampoSelect, CampoTexto, Card, Estado, Pantalla } from "../components";
import { perfilVacio, useAppData } from "../hooks/useAppData";
import { ErrorApi } from "../services/api";
import { normalizarTelefono, reglas } from "../services/validaciones";
import { TIPOS_SANGRE, type Alergia, type PerfilMedico } from "../types";

const colorSeveridad = { leve: "neutro", moderada: "alerta", severa: "peligro" } as const;

export function PerfilDetalle() {
  const { perfil } = useAppData();
  const navigate = useNavigate();
  if (!perfil) {
    return (
      <Pantalla titulo="Perfil médico">
        <Aviso tipo="info">Aún no has registrado tu perfil médico.</Aviso>
        <Boton onClick={() => navigate("/perfil/editar")}>Completar mi perfil</Boton>
      </Pantalla>
    );
  }
  return (
    <Pantalla titulo="Perfil médico" accion={<button className="link-claro" onClick={() => navigate("/perfil/editar")}>Editar</button>}>
      <Card titulo="Datos generales">
        <dl className="datos">
          <dt>Tipo de sangre</dt><dd className="dato-grande">{perfil.tipoSangre}</dd>
          <dt>Fecha de nacimiento</dt><dd>{perfil.fechaNacimiento}</dd>
          <dt>ARS</dt><dd>{perfil.ars || "—"} {perfil.ars && !perfil.mostrarArs && <Estado tipo="neutro">Oculta en ficha</Estado>}</dd>
          <dt>Médico tratante</dt><dd>{perfil.medicoTratante || "—"}</dd>
          <dt>Donante de órganos</dt><dd>{perfil.donanteOrganos ? "Sí" : "No"}</dd>
        </dl>
      </Card>
      <Card titulo="Alergias">
        {perfil.sinAlergias ? <p className="tenue">Sin alergias conocidas</p> : (
          <ul className="lista">
            {perfil.alergias.map((a) => (
              <li key={a.idAlergia}>
                <span><b>{a.sustancia}</b>{a.reaccion && <small>{a.reaccion}</small>}</span>
                <Estado tipo={colorSeveridad[a.severidad]}>{a.severidad}</Estado>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <Card titulo="Condiciones crónicas">
        {perfil.condiciones.length === 0 ? <p className="tenue">Ninguna registrada</p> : (
          <ul className="lista">
            {perfil.condiciones.map((c) => (
              <li key={c.idCondicion}><b>{c.nombre}</b>{c.codigoCie10 && <Estado tipo="neutro">CIE-10 {c.codigoCie10}</Estado>}</li>
            ))}
          </ul>
        )}
      </Card>
      <Card titulo="Medicamentos">
        {perfil.medicamentos.length === 0 ? <p className="tenue">Ninguno registrado</p> : (
          <ul className="lista">
            {perfil.medicamentos.map((m) => (
              <li key={m.idMedicamento}><span><b>{m.nombre}</b><small>{m.dosis} · {m.frecuencia}</small></span></li>
            ))}
          </ul>
        )}
      </Card>
    </Pantalla>
  );
}

export function PerfilFormulario() {
  const { perfil, guardarPerfil } = useAppData();
  const navigate = useNavigate();
  const [f, setF] = useState<PerfilMedico>(perfil ?? perfilVacio);
  const [al, setAl] = useState<{ sustancia: string; severidad: Alergia["severidad"] }>({ sustancia: "", severidad: "moderada" });
  const [co, setCo] = useState({ nombre: "", codigoCie10: "" });
  const [me, setMe] = useState({ nombre: "", dosis: "", frecuencia: "" });
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [errorApi, setErrorApi] = useState("");
  const [enviando, setEnviando] = useState(false);
  const id = () => -Date.now();

  function agregarAlergia() {
    const s = al.sustancia.trim();
    if (!s) return setErrores({ ...errores, alergia: "Escribe la sustancia." });
    if (f.alergias.some((a) => a.sustancia.toLowerCase() === s.toLowerCase())) return setErrores({ ...errores, alergia: "Esa alergia ya está registrada." });
    setF({ ...f, sinAlergias: false, alergias: [...f.alergias, { idAlergia: id(), sustancia: s, tipo: "otro", severidad: al.severidad, visibleEnFicha: true }] });
    setAl({ sustancia: "", severidad: "moderada" });
    setErrores({ ...errores, alergia: "", alergias: "" });
  }
  function agregarCondicion() {
    const n = co.nombre.trim();
    if (!n) return setErrores({ ...errores, condicion: "Escribe la condición." });
    const cie = co.codigoCie10.trim().toUpperCase();
    if (cie && !/^[A-Z][0-9]{2}(\.[0-9]{1,3})?$/.test(cie)) return setErrores({ ...errores, condicion: "Código CIE-10 inválido (ej.: E11 o J45.9)." });
    if (f.condiciones.some((c) => c.nombre.toLowerCase() === n.toLowerCase())) return setErrores({ ...errores, condicion: "Esa condición ya está registrada." });
    setF({ ...f, condiciones: [...f.condiciones, { idCondicion: id(), nombre: n, codigoCie10: cie, visibleEnFicha: true }] });
    setCo({ nombre: "", codigoCie10: "" });
    setErrores({ ...errores, condicion: "" });
  }
  function agregarMedicamento() {
    if (!me.nombre.trim() || !me.dosis.trim() || !me.frecuencia.trim()) return setErrores({ ...errores, medicamento: "Completa nombre, dosis y frecuencia." });
    setF({ ...f, medicamentos: [...f.medicamentos, { idMedicamento: id(), nombre: me.nombre.trim(), dosis: me.dosis.trim(), frecuencia: me.frecuencia.trim(), visibleEnFicha: true }] });
    setMe({ nombre: "", dosis: "", frecuencia: "" });
    setErrores({ ...errores, medicamento: "" });
  }

  async function enviar(e: FormEvent) {
    e.preventDefault();
    const telMed = f.telefonoMedico ? normalizarTelefono(f.telefonoMedico) : "";
    const err = {
      fecha: f.fechaNacimiento ? reglas.fechaPasada(f.fechaNacimiento) : "La fecha de nacimiento es obligatoria.",
      alergias: f.sinAlergias || f.alergias.length > 0 ? "" : "Registra al menos una alergia o marca «Sin alergias conocidas».",
      telefonoMedico: telMed ? reglas.telefono(telMed) : "",
    };
    setErrores(err);
    setErrorApi("");
    if (Object.values(err).some(Boolean)) return;
    setEnviando(true);
    try {
      await guardarPerfil({ ...f, telefonoMedico: telMed });
      navigate("/perfil");
    } catch (e) {
      setErrorApi((e as ErrorApi).message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Pantalla titulo={perfil ? "Editar perfil médico" : "Completa tu perfil"} volver tabs={false}>
      <form onSubmit={enviar} noValidate>
        <Card titulo="Datos generales">
          <div className="fila">
            <CampoSelect etiqueta="Tipo de sangre" required value={f.tipoSangre} onChange={(e) => setF({ ...f, tipoSangre: e.target.value as PerfilMedico["tipoSangre"] })} opciones={TIPOS_SANGRE.map((t) => ({ valor: t, texto: t }))} />
            <CampoSelect etiqueta="Sexo" required value={f.sexo} onChange={(e) => setF({ ...f, sexo: e.target.value as PerfilMedico["sexo"] })} opciones={[{ valor: "F", texto: "Femenino" }, { valor: "M", texto: "Masculino" }, { valor: "O", texto: "Otro" }]} />
          </div>
          <CampoTexto etiqueta="Fecha de nacimiento" type="date" required value={f.fechaNacimiento} onChange={(e) => { setF({ ...f, fechaNacimiento: e.target.value }); setErrores({ ...errores, fecha: "" }); }} error={errores.fecha} />
          <div className="fila">
            <CampoTexto etiqueta="ARS" value={f.ars ?? ""} onChange={(e) => setF({ ...f, ars: e.target.value })} />
            <CampoTexto etiqueta="N.º de afiliado" value={f.numeroAfiliado ?? ""} onChange={(e) => setF({ ...f, numeroAfiliado: e.target.value })} ayuda="Se guarda cifrado" />
          </div>
          <CampoTexto etiqueta="Médico tratante" value={f.medicoTratante ?? ""} onChange={(e) => setF({ ...f, medicoTratante: e.target.value })} />
          <CampoTexto etiqueta="Teléfono del médico" type="tel" value={f.telefonoMedico ?? ""} onChange={(e) => setF({ ...f, telefonoMedico: e.target.value })} error={errores.telefonoMedico} ayuda="Ej.: 809-555-0201" />
        </Card>

        <Card titulo="Alergias">
          <label className="check">
            <input type="checkbox" checked={f.sinAlergias} onChange={(e) => setF({ ...f, sinAlergias: e.target.checked, alergias: e.target.checked ? [] : f.alergias })} />
            Sin alergias conocidas
          </label>
          {!f.sinAlergias && (
            <>
              <ul className="lista">
                {f.alergias.map((a) => (
                  <li key={a.idAlergia}>
                    <b>{a.sustancia}</b>
                    <span className="acciones">
                      <Estado tipo={colorSeveridad[a.severidad]}>{a.severidad}</Estado>
                      <button type="button" className="quitar" aria-label={`Quitar ${a.sustancia}`} onClick={() => setF({ ...f, alergias: f.alergias.filter((x) => x.idAlergia !== a.idAlergia) })}>✕</button>
                    </span>
                  </li>
                ))}
              </ul>
              <div className="fila fila-agregar">
                <CampoTexto etiqueta="Nueva alergia" value={al.sustancia} onChange={(e) => setAl({ ...al, sustancia: e.target.value })} error={errores.alergia} />
                <CampoSelect etiqueta="Severidad" value={al.severidad} onChange={(e) => setAl({ ...al, severidad: e.target.value as Alergia["severidad"] })} opciones={["leve", "moderada", "severa"].map((s) => ({ valor: s, texto: s }))} />
              </div>
              <Boton type="button" variante="secundario" onClick={agregarAlergia}>+ Agregar alergia</Boton>
            </>
          )}
          {errores.alergias && <small className="error">{errores.alergias}</small>}
        </Card>

        <Card titulo="Condiciones crónicas">
          <ul className="lista">
            {f.condiciones.map((c) => (
              <li key={c.idCondicion}>
                <span><b>{c.nombre}</b>{c.codigoCie10 && <small>CIE-10 {c.codigoCie10}</small>}</span>
                <button type="button" className="quitar" aria-label={`Quitar ${c.nombre}`} onClick={() => setF({ ...f, condiciones: f.condiciones.filter((x) => x.idCondicion !== c.idCondicion) })}>✕</button>
              </li>
            ))}
          </ul>
          <div className="fila fila-agregar">
            <CampoTexto etiqueta="Condición" value={co.nombre} onChange={(e) => setCo({ ...co, nombre: e.target.value })} error={errores.condicion} />
            <CampoTexto etiqueta="CIE-10 (opcional)" value={co.codigoCie10} onChange={(e) => setCo({ ...co, codigoCie10: e.target.value })} />
          </div>
          <Boton type="button" variante="secundario" onClick={agregarCondicion}>+ Agregar condición</Boton>
        </Card>

        <Card titulo="Medicamentos">
          <ul className="lista">
            {f.medicamentos.map((m) => (
              <li key={m.idMedicamento}>
                <span><b>{m.nombre}</b><small>{m.dosis} · {m.frecuencia}</small></span>
                <button type="button" className="quitar" aria-label={`Quitar ${m.nombre}`} onClick={() => setF({ ...f, medicamentos: f.medicamentos.filter((x) => x.idMedicamento !== m.idMedicamento) })}>✕</button>
              </li>
            ))}
          </ul>
          <CampoTexto etiqueta="Medicamento" value={me.nombre} onChange={(e) => setMe({ ...me, nombre: e.target.value })} error={errores.medicamento} />
          <div className="fila">
            <CampoTexto etiqueta="Dosis" value={me.dosis} onChange={(e) => setMe({ ...me, dosis: e.target.value })} ayuda="Ej.: 50 mg" />
            <CampoTexto etiqueta="Frecuencia" value={me.frecuencia} onChange={(e) => setMe({ ...me, frecuencia: e.target.value })} ayuda="Ej.: cada 12 h" />
          </div>
          <Boton type="button" variante="secundario" onClick={agregarMedicamento}>+ Agregar medicamento</Boton>
        </Card>

        <Card titulo="Visibilidad en la ficha pública">
          <label className="check"><input type="checkbox" checked={f.mostrarArs} onChange={(e) => setF({ ...f, mostrarArs: e.target.checked })} />Mostrar mi ARS al escanear el QR</label>
          <label className="check"><input type="checkbox" checked={f.mostrarMedico} onChange={(e) => setF({ ...f, mostrarMedico: e.target.checked })} />Mostrar mi médico tratante</label>
          <label className="check"><input type="checkbox" checked={f.donanteOrganos} onChange={(e) => setF({ ...f, donanteOrganos: e.target.checked })} />Soy donante de órganos</label>
        </Card>
        <Aviso>{errorApi}</Aviso>
        <Boton type="submit" disabled={enviando}>{enviando ? "Guardando…" : "Guardar perfil"}</Boton>
        {!perfil && <p className="centro tenue"><Link to="/panel">Completar más tarde</Link></p>}
      </form>
    </Pantalla>
  );
}
