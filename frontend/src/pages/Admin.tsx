// Panel de administración: gestión de usuarios (HU-12) y bitácora de accesos (HU-13).
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Aviso, Card, Cargando, Estado, Pantalla } from "../components";
import { useAppData } from "../hooks/useAppData";
import { api } from "../services/api";
import type { UsuarioAdmin } from "../types";

export function Admin() {
  const { cerrarSesion } = useAppData();
  const navigate = useNavigate();
  const [usuarios, setUsuarios] = useState<UsuarioAdmin[] | null>(null);
  const [accesos, setAccesos] = useState<{ idAcceso: number; fechaHora: string; titular: string; agente: string; ip: string }[]>([]);
  const [error, setError] = useState("");

  const cargar = useCallback(async () => {
    try {
      const [u, a] = await Promise.all([api.adminUsuarios(), api.adminAccesos()]);
      setUsuarios(u);
      setAccesos(a);
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);
  useEffect(() => {
    cargar();
  }, [cargar]);

  async function cambiar(u: UsuarioAdmin) {
    setError("");
    try {
      await api.adminEstado(u.idUsuario, !u.activo);
      await cargar();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <Pantalla titulo="Administración" tabs={false} accion={<button className="link-claro" onClick={() => { cerrarSesion(); navigate("/"); }}>Salir</button>}>
      <Aviso>{error}</Aviso>
      <Card titulo="Usuarios" extra={usuarios && <Estado tipo="neutro">{usuarios.length}</Estado>}>
        {!usuarios ? <Cargando /> : (
          <div className="tabla-scroll"><table className="tabla-admin">
            <thead><tr><th>Usuario</th><th>Perfil</th><th>Estado</th></tr></thead>
            <tbody>
              {usuarios.map((u) => (
                <tr key={u.idUsuario}>
                  <td><b>{u.nombre}</b><br /><small className="tenue">{u.correo}</small></td>
                  <td>{u.rol === "admin" ? <Estado tipo="neutro">Admin</Estado> : u.tienePerfil ? `Sí · ${u.contactos} cont.` : "No"}</td>
                  <td><Estado tipo={u.activo ? "ok" : "peligro"}>{u.activo ? "Activo" : "Inactivo"}</Estado>
                    {u.rol !== "admin" && <><br /><button className="link-accion" onClick={() => cambiar(u)}>{u.activo ? "Desactivar" : "Activar"}</button></>}</td>
                </tr>
              ))}
            </tbody>
          </table></div>
        )}
      </Card>
      <Card titulo="Bitácora de accesos a fichas">
        {accesos.length === 0 ? <p className="tenue">Sin accesos registrados.</p> : (
          <table className="tabla-admin">
            <thead><tr><th>Fecha</th><th>Titular</th><th>Dispositivo</th></tr></thead>
            <tbody>
              {accesos.map((a) => (
                <tr key={a.idAcceso}><td>{a.fechaHora}</td><td>{a.titular}</td><td>{a.agente}<br /><small className="tenue">{a.ip}</small></td></tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </Pantalla>
  );
}
