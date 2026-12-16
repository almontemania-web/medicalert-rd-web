// Perfil médico: detalle (HU-03) y formulario de edición (HU-03, HU-04).
import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Boton, CampoSelect, CampoTexto, Card, Estado, Pantalla } from "../components";
import { useAppData } from "../hooks/useAppData";
import { reglas } from "../services/validaciones";
import { TIPOS_SANGRE, type Alergia, type PerfilMedico } from "../types";

const colorSeveridad = { leve: "neutro", moderada: "alerta", severa: "peligro" } as const;

export function PerfilDetalle() {
  const { perfil } = useAppData();
  const navigate = useNavigate();
  return (
    <Pantalla titulo="Perfil médico" accion={<button className="link-claro" onClick={() => navigate("/perfil/editar")}>Editar</button>}>
      <Card titulo="Datos generales">
        <dl className="datos">
          <dt>Tipo de sangre</dt><dd className="dato-grande">{perfil.tipoSangre}</dd>
          <dt>Fecha de nacimiento</dt><dd>{perfil.fechaNacimiento}</dd>
          <dt>ARS</dt><dd>{perfil.ars || "—"} {perfil.mostrarArs ? "" : <Estado tipo="neutro">Oculto en ficha</Estado>}</dd>
          <dt>Médico tratante</dt><dd>{perfil.medicoTratante || "—"}</dd>
          <dt>Donante de órganos</dt><dd>{perfil.donanteOrganos ? "Sí" : "No"}</dd>
        </dl>
      </Card>
      <Card titulo="Alergias">
        {perfil.sinAlergias ? (
          <p className="tenue">Sin alergias conocidas</p>
        ) : (
          <ul className="lista">
            {perfil.alergias.map((a) => (
              <li key={a.idAlergia}>
                <span>
                  <b>{a.sustancia}</b>
                  <small>{a.reaccion}</small>
                </span>
                <Estado tipo={colorSeveridad[a.severidad]}>{a.severidad}</Estado>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <Card titulo="Condiciones crónicas">
        <ul className="lista">
          {perfil.condiciones.map((c) => (
            <li key={c.idCondicion}>
              <b>{c.nombre}</b>
              {c.codigoCie10 && <Estado tipo="neutro">CIE-10 {c.codigoCie10}</Estado>}
            </li>
          ))}
        </ul>
      </Card>
      <Card titulo="Medicamentos">
        <ul className="lista">
          {perfil.medicamentos.map((m) => (
            <li key={m.idMedicamento}>
              <span>
                <b>{m.nombre}</b>
                <small>{m.dosis} · {m.frecuencia}</small>
              </span>
            </li>
          ))}
        </ul>
      </Card>
    </Pantalla>
  );
}

export function PerfilFormulario() {
  const { perfil, guardarPerfil } = useAppData();
  const navigate = useNavigate();
  const [f, setF] = useState<PerfilMedico>(perfil);
  const [nueva, setNueva] = useState<{ sustancia: string; severidad: Alergia["severidad"] }>({ sustancia: "", severidad: "moderada" });
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [guardado, setGuardado] = useState(false);

  function agregarAlergia() {
    if (!nueva.sustancia.trim()) return;
    if (f.alergias.some((a) => a.sustancia.toLowerCase() === nueva.sustancia.trim().toLowerCase())) {
      setErrores({ ...errores, alergia: "Esa alergia ya está registrada." });
      return;
    }
    setF({
      ...f,
      sinAlergias: false,
      alergias: [...f.alergias, { idAlergia: Date.now(), sustancia: nueva.sustancia.trim(), tipo: "otro", severidad: nueva.severidad, visibleEnFicha: true }],
    });
    setNueva({ sustancia: "", severidad: "moderada" });
    setErrores({ ...errores, alergia: "" });
  }

  function enviar(e: FormEvent) {
    e.preventDefault();
    const err = {
      fecha: reglas.fechaPasada(f.fechaNacimiento),
      alergias: f.sinAlergias || f.alergias.length > 0 ? "" : "Registra al menos una alergia o marca «Sin alergias conocidas».",
      telefonoMedico: f.telefonoMedico ? reglas.telefono(f.telefonoMedico) : "",
    };
    setErrores(err);
    if (Object.values(err).some(Boolean)) return;
    guardarPerfil(f);
    setGuardado(true);
    setTimeout(() => navigate("/perfil"), 700);
  }

  return (
    <Pantalla titulo="Editar perfil médico" volver tabs={false}>
      <form onSubmit={enviar} noValidate>
        <Card titulo="Datos generales">
          <div className="fila">
            <CampoSelect etiqueta="Tipo de sangre" required value={f.tipoSangre} onChange={(e) => setF({ ...f, tipoSangre: e.target.value as PerfilMedico["tipoSangre"] })} opciones={TIPOS_SANGRE.map((t) => ({ valor: t, texto: t }))} />
            <CampoSelect etiqueta="Sexo" required value={f.sexo} onChange={(e) => setF({ ...f, sexo: e.target.value as PerfilMedico["sexo"] })} opciones={[{ valor: "F", texto: "Femenino" }, { valor: "M", texto: "Masculino" }, { valor: "O", texto: "Otro" }]} />
          </div>
          <CampoTexto etiqueta="Fecha de nacimiento" type="date" required value={f.fechaNacimiento} onChange={(e) => { setF({ ...f, fechaNacimiento: e.target.value }); setErrores({ ...errores, fecha: "" }); }} error={errores.fecha} />
          <CampoTexto etiqueta="ARS" value={f.ars ?? ""} onChange={(e) => setF({ ...f, ars: e.target.value })} />
          <CampoTexto etiqueta="Médico tratante" value={f.medicoTratante ?? ""} onChange={(e) => setF({ ...f, medicoTratante: e.target.value })} />
          <CampoTexto etiqueta="Teléfono del médico" type="tel" value={f.telefonoMedico ?? ""} onChange={(e) => setF({ ...f, telefonoMedico: e.target.value })} error={errores.telefonoMedico} ayuda="+1809XXXXXXX" />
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
                <CampoTexto etiqueta="Nueva alergia" value={nueva.sustancia} onChange={(e) => setNueva({ ...nueva, sustancia: e.target.value })} error={errores.alergia} />
                <CampoSelect etiqueta="Severidad" value={nueva.severidad} onChange={(e) => setNueva({ ...nueva, severidad: e.target.value as Alergia["severidad"] })} opciones={["leve", "moderada", "severa"].map((s) => ({ valor: s, texto: s }))} />
              </div>
              <Boton type="button" variante="secundario" onClick={agregarAlergia}>+ Agregar alergia</Boton>
            </>
          )}
          {errores.alergias && <small className="error">{errores.alergias}</small>}
        </Card>

        <Card titulo="Visibilidad en la ficha pública">
          <label className="check">
            <input type="checkbox" checked={f.mostrarArs} onChange={(e) => setF({ ...f, mostrarArs: e.target.checked })} />
            Mostrar mi ARS al escanear el QR
          </label>
          <label className="check">
            <input type="checkbox" checked={f.mostrarMedico} onChange={(e) => setF({ ...f, mostrarMedico: e.target.checked })} />
            Mostrar mi médico tratante
          </label>
          <label className="check">
            <input type="checkbox" checked={f.donanteOrganos} onChange={(e) => setF({ ...f, donanteOrganos: e.target.checked })} />
            Soy donante de órganos
          </label>
        </Card>
        <Boton type="submit">{guardado ? "✓ Guardado" : "Guardar perfil"}</Boton>
      </form>
    </Pantalla>
  );
}
