// Credencial QR (HU-05, HU-10), ficha pública de emergencia (HU-06, HU-07) y alerta SOS (HU-09).
import { QRCodeSVG } from "qrcode.react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Boton, Card, Estado, Pantalla } from "../components";
import { useAppData } from "../hooks/useAppData";
import { useGeolocalizacion } from "../hooks/useGeolocalizacion";
import { accesosPrueba } from "../services/datosPrueba";

function urlFicha(token: string) {
  return `${window.location.origin}${window.location.pathname}#/e/${token}`;
}

export function Credencial() {
  const { usuario, perfil, token, regenerarToken } = useAppData();
  const navigate = useNavigate();
  const [confirmar, setConfirmar] = useState(false);
  return (
    <Pantalla titulo="Mi credencial QR">
      <Card>
        <div className="credencial">
          <div className="credencial-cabecera">✚ MedicAlert RD · Emergencia médica</div>
          <QRCodeSVG value={urlFicha(token.token)} size={190} level="M" />
          <p><b>{usuario?.nombre ?? "María"} {usuario?.apellido ?? "Rodríguez"}</b> · Sangre {perfil.tipoSangre}</p>
          <Estado tipo={token.activo ? "ok" : "peligro"}>{token.activo ? "Activa" : "Revocada"} desde {token.fechaCreacion}</Estado>
        </div>
      </Card>
      <Boton variante="secundario" onClick={() => navigate(`/e/${token.token}`)}>Ver ficha como socorrista</Boton>
      {!confirmar ? (
        <Boton variante="peligro" onClick={() => setConfirmar(true)}>Revocar y generar nuevo QR</Boton>
      ) : (
        <Card titulo="¿Revocar la credencial actual?">
          <p className="tenue">El QR anterior dejará de funcionar. Úsalo si perdiste tu credencial impresa.</p>
          <div className="fila">
            <Boton variante="secundario" onClick={() => setConfirmar(false)}>Cancelar</Boton>
            <Boton variante="peligro" onClick={() => { regenerarToken(); setConfirmar(false); }}>Sí, revocar</Boton>
          </div>
        </Card>
      )}
      <Card titulo="Últimos accesos a tu ficha">
        <ul className="lista">
          {accesosPrueba.map((a) => (
            <li key={a.idAcceso}>
              <span>{a.fechaHora}</span>
              <small>{a.agente}</small>
            </li>
          ))}
        </ul>
      </Card>
    </Pantalla>
  );
}

export function FichaEmergencia() {
  const { token: tokenUrl } = useParams();
  const { token, perfil, contactos, usuario } = useAppData();
  const valido = tokenUrl === token.token && token.activo;
  const principal = contactos[0];

  if (!valido) {
    return (
      <div className="ficha">
        <div className="ficha-cabecera peligro">Credencial inválida o revocada</div>
        <p className="centro">Este código QR ya no está activo. Pide al paciente su credencial actualizada.</p>
        <p className="centro"><Link to="/">Ir a MedicAlert RD</Link></p>
      </div>
    );
  }
  return (
    <div className="ficha">
      <div className="ficha-cabecera">✚ FICHA DE EMERGENCIA MÉDICA</div>
      <div className="ficha-paciente">
        <h1>{usuario?.nombre ?? "María"} {usuario?.apellido ?? "Rodríguez"}</h1>
        <div className="sangre">{perfil.tipoSangre}</div>
      </div>
      <section className="ficha-bloque critico">
        <h2>⚠ Alergias</h2>
        {perfil.sinAlergias ? <p>Sin alergias conocidas</p> : perfil.alergias.filter((a) => a.visibleEnFicha).map((a) => (
          <p key={a.idAlergia}><b>{a.sustancia}</b> — {a.severidad}{a.reaccion ? ` (${a.reaccion})` : ""}</p>
        ))}
      </section>
      <section className="ficha-bloque">
        <h2>Condiciones</h2>
        {perfil.condiciones.filter((c) => c.visibleEnFicha).map((c) => <p key={c.idCondicion}>{c.nombre}</p>)}
      </section>
      <section className="ficha-bloque">
        <h2>Medicamentos</h2>
        {perfil.medicamentos.filter((m) => m.visibleEnFicha).map((m) => <p key={m.idMedicamento}>{m.nombre} · {m.dosis} · {m.frecuencia}</p>)}
      </section>
      {(perfil.mostrarArs || perfil.mostrarMedico) && (
        <section className="ficha-bloque">
          {perfil.mostrarArs && perfil.ars && <p><b>ARS:</b> {perfil.ars}</p>}
          {perfil.mostrarMedico && perfil.medicoTratante && <p><b>Médico:</b> {perfil.medicoTratante} {perfil.telefonoMedico && <a href={`tel:${perfil.telefonoMedico}`}>{perfil.telefonoMedico}</a>}</p>}
          {perfil.donanteOrganos && <p><b>Donante de órganos</b></p>}
        </section>
      )}
      {principal && (
        <a className="btn btn-peligro ficha-llamar" href={`tel:${principal.telefono}`}>☎ Llamar a {principal.nombre} ({principal.parentesco})</a>
      )}
      <a className="btn btn-secundario ficha-llamar" href="tel:911">Llamar al 9-1-1</a>
      <p className="nota-demo">Este acceso quedó registrado y se notificó al titular.</p>
    </div>
  );
}

export function Sos() {
  const { contactos, usuario } = useAppData();
  const { ubicacion, estado, obtener } = useGeolocalizacion();
  const mapa = ubicacion ? `https://maps.google.com/?q=${ubicacion.lat},${ubicacion.lng}` : "";
  const mensaje = encodeURIComponent(
    `🚨 ALERTA MedicAlert RD: ${usuario?.nombre ?? "María"} necesita ayuda.${mapa ? ` Ubicación: ${mapa}` : ""}`,
  );
  return (
    <Pantalla titulo="Alerta SOS" volver tabs={false}>
      <div className="sos">
        <button className={"sos-boton" + (estado === "buscando" ? " pulsando" : "")} onClick={obtener} aria-label="Obtener ubicación para la alerta">
          SOS
        </button>
        <p className="centro">
          {estado === "inactivo" && "Pulsa el botón para obtener tu ubicación."}
          {estado === "buscando" && "Obteniendo tu ubicación…"}
          {estado === "listo" && "Ubicación lista. Elige a quién enviar la alerta."}
          {estado === "error" && "No se pudo obtener la ubicación. Puedes enviar la alerta sin ella."}
        </p>
      </div>
      {contactos.map((c) => (
        <Card key={c.idContacto}>
          <div className="contacto">
            <span className="prioridad">{c.prioridad}</span>
            <span className="contacto-datos"><b>{c.nombre}</b><small>{c.parentesco}</small></span>
            <a className="btn btn-primario btn-chico" href={`https://wa.me/${c.telefono.replace("+", "")}?text=${mensaje}`} target="_blank" rel="noreferrer">WhatsApp</a>
            <a className="btn btn-secundario btn-chico" href={`sms:${c.telefono}?body=${mensaje}`}>SMS</a>
          </div>
        </Card>
      ))}
      <a className="btn btn-peligro" href="tel:911">Llamar al 9-1-1</a>
    </Pantalla>
  );
}
