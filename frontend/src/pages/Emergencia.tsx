// Credencial QR (HU-05, HU-10), ficha pública de emergencia (HU-06, HU-07) y alerta SOS (HU-09).
import { QRCodeSVG } from "qrcode.react";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Aviso, Boton, Card, Cargando, Estado, Pantalla } from "../components";
import { useAppData } from "../hooks/useAppData";
import { useGeolocalizacion } from "../hooks/useGeolocalizacion";
import { api } from "../services/api";
import type { FichaPublica } from "../types";

function urlFicha(token: string) {
  return `${window.location.origin}${window.location.pathname}#/e/${token}`;
}

export function Credencial() {
  const { usuario, perfil, token, accesos, regenerarToken, recargar } = useAppData();
  const navigate = useNavigate();
  const [confirmar, setConfirmar] = useState(false);
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");

  useEffect(() => {
    recargar(); // actualiza la bitácora de accesos al entrar
  }, [recargar]);

  if (!perfil || !token) {
    return (
      <Pantalla titulo="Mi credencial QR">
        <Aviso tipo="info">Tu credencial se genera al guardar tu perfil médico.</Aviso>
        <Boton onClick={() => navigate("/perfil/editar")}>Completar mi perfil</Boton>
      </Pantalla>
    );
  }

  async function regenerar() {
    setError("");
    try {
      await regenerarToken();
      setOk("Se generó un QR nuevo. El anterior ya no funciona.");
    } catch (e) {
      setError((e as Error).message);
    }
    setConfirmar(false);
  }

  return (
    <Pantalla titulo="Mi credencial QR">
      <Aviso>{error}</Aviso>
      <Aviso tipo="ok">{ok}</Aviso>
      <Card>
        <div className="credencial">
          <div className="credencial-cabecera">✚ MedicAlert RD · Emergencia médica</div>
          <QRCodeSVG value={urlFicha(token.token)} size={190} level="M" />
          <p><b>{usuario?.nombre} {usuario?.apellido}</b> · Sangre {perfil.tipoSangre}</p>
          <Estado tipo="ok">Activa desde {token.fechaCreacion}</Estado>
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
            <Boton variante="peligro" onClick={regenerar}>Sí, revocar</Boton>
          </div>
        </Card>
      )}
      <Card titulo="Últimos accesos a tu ficha">
        {accesos.length === 0 ? <p className="tenue">Nadie ha consultado tu ficha todavía.</p> : (
          <ul className="lista">
            {accesos.map((a) => (
              <li key={a.idAcceso}><span>{a.fechaHora}</span><small>{a.agente}</small></li>
            ))}
          </ul>
        )}
      </Card>
    </Pantalla>
  );
}

export function FichaEmergencia() {
  const { token = "" } = useParams();
  const [ficha, setFicha] = useState<FichaPublica | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api.ficha(token).then(setFicha).catch((e) => setError(e.message));
  }, [token]);

  if (error) {
    return (
      <div className="ficha">
        <div className="ficha-cabecera peligro">{error}</div>
        <p className="centro">Este código QR no está activo. Pide al paciente su credencial actualizada o llama al 9-1-1.</p>
        <a className="btn btn-peligro ficha-llamar" href="tel:911">Llamar al 9-1-1</a>
        <p className="centro"><Link to="/">Ir a MedicAlert RD</Link></p>
      </div>
    );
  }
  if (!ficha) return <div className="ficha"><div className="ficha-cabecera">✚ FICHA DE EMERGENCIA MÉDICA</div><Cargando /></div>;

  return (
    <div className="ficha">
      <div className="ficha-cabecera">✚ FICHA DE EMERGENCIA MÉDICA</div>
      <div className="ficha-paciente">
        <h1>{ficha.nombre}</h1>
        <div className="sangre">{ficha.tipoSangre}</div>
      </div>
      <section className="ficha-bloque critico">
        <h2>⚠ Alergias</h2>
        {ficha.sinAlergias ? <p>Sin alergias conocidas</p> : ficha.alergias.map((a) => (
          <p key={a.sustancia}><b>{a.sustancia}</b> — {a.severidad}{a.reaccion ? ` (${a.reaccion})` : ""}</p>
        ))}
      </section>
      {ficha.condiciones.length > 0 && (
        <section className="ficha-bloque">
          <h2>Condiciones</h2>
          {ficha.condiciones.map((c) => <p key={c}>{c}</p>)}
        </section>
      )}
      {ficha.medicamentos.length > 0 && (
        <section className="ficha-bloque">
          <h2>Medicamentos</h2>
          {ficha.medicamentos.map((m) => <p key={m.nombre}>{m.nombre} · {m.dosis} · {m.frecuencia}</p>)}
        </section>
      )}
      {(ficha.ars || ficha.medico || ficha.donanteOrganos) && (
        <section className="ficha-bloque">
          {ficha.ars && <p><b>ARS:</b> {ficha.ars}</p>}
          {ficha.medico && <p><b>Médico:</b> {ficha.medico.nombre} {ficha.medico.telefono && <a href={`tel:${ficha.medico.telefono}`}>{ficha.medico.telefono}</a>}</p>}
          {ficha.donanteOrganos && <p><b>Donante de órganos</b></p>}
        </section>
      )}
      {ficha.contactoPrincipal && (
        <a className="btn btn-peligro ficha-llamar" href={`tel:${ficha.contactoPrincipal.telefono}`}>
          ☎ Llamar a {ficha.contactoPrincipal.nombre} ({ficha.contactoPrincipal.parentesco})
        </a>
      )}
      <a className="btn btn-secundario ficha-llamar" href="tel:911">Llamar al 9-1-1</a>
      <p className="nota-demo">Este acceso quedó registrado y el titular puede verlo.</p>
    </div>
  );
}

export function Sos() {
  const { contactos, usuario } = useAppData();
  const navigate = useNavigate();
  const { ubicacion, estado, obtener } = useGeolocalizacion();
  const mapa = ubicacion ? `https://maps.google.com/?q=${ubicacion.lat},${ubicacion.lng}` : "";
  const mensaje = encodeURIComponent(`🚨 ALERTA MedicAlert RD: ${usuario?.nombre ?? ""} ${usuario?.apellido ?? ""} necesita ayuda.${mapa ? ` Ubicación: ${mapa}` : ""}`);
  return (
    <Pantalla titulo="Alerta SOS" volver tabs={false}>
      <div className="sos">
        <button className={"sos-boton" + (estado === "buscando" ? " pulsando" : "")} onClick={obtener} aria-label="Obtener ubicación para la alerta">SOS</button>
        <p className="centro">
          {estado === "inactivo" && "Pulsa el botón para obtener tu ubicación."}
          {estado === "buscando" && "Obteniendo tu ubicación…"}
          {estado === "listo" && "Ubicación lista. Elige a quién enviar la alerta."}
          {estado === "error" && "No se pudo obtener la ubicación. Puedes enviar la alerta sin ella."}
        </p>
      </div>
      {contactos.length === 0 && (
        <>
          <Aviso tipo="info">No tienes contactos de emergencia registrados.</Aviso>
          <Boton variante="secundario" onClick={() => navigate("/contactos/nuevo")}>Agregar contacto</Boton>
        </>
      )}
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
