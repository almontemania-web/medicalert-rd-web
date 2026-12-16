// Pantalla de inicio del titular, con accesos a cada módulo.
import { Link, useNavigate } from "react-router-dom";
import { Card, Estado, Pantalla } from "../components";
import { useAppData } from "../hooks/useAppData";

export function Panel() {
  const { usuario, perfil, contactos, token, cerrarSesion } = useAppData();
  const navigate = useNavigate();
  const nombre = usuario?.nombre ?? "María";
  const completo = perfil.tipoSangre && (perfil.sinAlergias || perfil.alergias.length > 0);

  return (
    <Pantalla
      titulo="Inicio"
      accion={
        <button className="link-claro" onClick={() => { cerrarSesion(); navigate("/"); }}>
          Salir
        </button>
      }
    >
      <p className="saludo">Hola, {nombre} 👋</p>
      <Link to="/sos" className="sos-acceso">
        <span className="sos-circulo">SOS</span>
        <span>
          <b>Alerta de emergencia</b>
          <br />
          Envía tu ubicación a tus contactos
        </span>
      </Link>
      <div className="rejilla">
        <Card titulo="Perfil médico" onClick={() => navigate("/perfil")} extra={<Estado tipo={completo ? "ok" : "alerta"}>{completo ? "Completo" : "Incompleto"}</Estado>}>
          <p className="dato-grande">{perfil.tipoSangre}</p>
          <p className="tenue">{perfil.alergias.length} alergias · {perfil.medicamentos.length} medicamentos</p>
        </Card>
        <Card titulo="Contactos" onClick={() => navigate("/contactos")} extra={<Estado tipo={contactos.length ? "ok" : "alerta"}>{contactos.length}/5</Estado>}>
          <p className="tenue">{contactos[0] ? `Principal: ${contactos[0].nombre}` : "Agrega tu primer contacto"}</p>
        </Card>
        <Card titulo="Credencial QR" onClick={() => navigate("/credencial")} extra={<Estado tipo={token.activo ? "ok" : "peligro"}>{token.activo ? "Activa" : "Revocada"}</Estado>}>
          <p className="tenue">Muéstrala o imprímela para tu billetera.</p>
        </Card>
      </div>
    </Pantalla>
  );
}
