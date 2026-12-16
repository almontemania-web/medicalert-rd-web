// Pantalla de inicio del titular, con accesos a cada módulo.
import { Link, useNavigate } from "react-router-dom";
import { Aviso, Card, Estado, Pantalla } from "../components";
import { useAppData } from "../hooks/useAppData";

export function Panel() {
  const { usuario, perfil, contactos, token, cerrarSesion } = useAppData();
  const navigate = useNavigate();

  return (
    <Pantalla
      titulo="Inicio"
      accion={<button className="link-claro" onClick={() => { cerrarSesion(); navigate("/"); }}>Salir</button>}
    >
      <p className="saludo">Hola, {usuario?.nombre} 👋</p>
      {!perfil && (
        <Aviso tipo="info">
          Completa tu perfil médico para generar tu credencial QR. <Link to="/perfil/editar">Completar ahora</Link>
        </Aviso>
      )}
      <Link to="/sos" className="sos-acceso">
        <span className="sos-circulo">SOS</span>
        <span>
          <b>Alerta de emergencia</b>
          <br />
          Envía tu ubicación a tus contactos
        </span>
      </Link>
      <div className="rejilla">
        <Card titulo="Perfil médico" onClick={() => navigate(perfil ? "/perfil" : "/perfil/editar")} extra={<Estado tipo={perfil ? "ok" : "alerta"}>{perfil ? "Completo" : "Pendiente"}</Estado>}>
          {perfil ? (
            <>
              <p className="dato-grande">{perfil.tipoSangre}</p>
              <p className="tenue">{perfil.sinAlergias ? "Sin alergias" : `${perfil.alergias.length} alergias`} · {perfil.medicamentos.length} medicamentos</p>
            </>
          ) : (
            <p className="tenue">Aún no registras tus datos médicos.</p>
          )}
        </Card>
        <Card titulo="Contactos" onClick={() => navigate("/contactos")} extra={<Estado tipo={contactos.length ? "ok" : "alerta"}>{contactos.length}/5</Estado>}>
          <p className="tenue">{contactos[0] ? `Principal: ${contactos[0].nombre}` : "Agrega tu primer contacto"}</p>
        </Card>
        <Card titulo="Credencial QR" onClick={() => navigate("/credencial")} extra={<Estado tipo={token ? "ok" : "neutro"}>{token ? "Activa" : "Sin generar"}</Estado>}>
          <p className="tenue">{token ? "Muéstrala o imprímela para tu billetera." : "Se genera al guardar tu perfil."}</p>
        </Card>
      </div>
    </Pantalla>
  );
}
