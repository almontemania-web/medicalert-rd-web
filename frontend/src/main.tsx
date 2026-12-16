import { StrictMode, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { HashRouter, Navigate, Route, Routes } from "react-router-dom";
import { Cargando } from "./components";
import { AppDataProvider, useAppData } from "./hooks/useAppData";
import { Login, Registro } from "./pages/Acceso";
import { Admin } from "./pages/Admin";
import { ContactoFormulario, ContactosLista } from "./pages/Contactos";
import { Credencial, FichaEmergencia, Sos } from "./pages/Emergencia";
import { Panel } from "./pages/Panel";
import { PerfilDetalle, PerfilFormulario } from "./pages/Perfil";
import "./styles.css";

/** Protege las pantallas que requieren sesión iniciada (y el rol indicado). */
function Privada({ children, rol = "titular" }: { children: ReactNode; rol?: "titular" | "admin" }) {
  const { usuario, cargando } = useAppData();
  if (!usuario) return <Navigate to="/" replace />;
  if (usuario.rol !== rol) return <Navigate to={usuario.rol === "admin" ? "/admin" : "/panel"} replace />;
  if (cargando) return <Cargando />;
  return <>{children}</>;
}

/** Si ya hay sesión, el login lleva directo a la pantalla principal. */
function Inicio() {
  const { usuario } = useAppData();
  if (usuario) return <Navigate to={usuario.rol === "admin" ? "/admin" : "/panel"} replace />;
  return <Login />;
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AppDataProvider>
      <HashRouter>
        <Routes>
          <Route path="/" element={<Inicio />} />
          <Route path="/registro" element={<Registro />} />
          <Route path="/e/:token" element={<FichaEmergencia />} />
          <Route path="/panel" element={<Privada><Panel /></Privada>} />
          <Route path="/perfil" element={<Privada><PerfilDetalle /></Privada>} />
          <Route path="/perfil/editar" element={<Privada><PerfilFormulario /></Privada>} />
          <Route path="/contactos" element={<Privada><ContactosLista /></Privada>} />
          <Route path="/contactos/nuevo" element={<Privada><ContactoFormulario /></Privada>} />
          <Route path="/contactos/:id" element={<Privada><ContactoFormulario /></Privada>} />
          <Route path="/credencial" element={<Privada><Credencial /></Privada>} />
          <Route path="/sos" element={<Privada><Sos /></Privada>} />
          <Route path="/admin" element={<Privada rol="admin"><Admin /></Privada>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </HashRouter>
    </AppDataProvider>
  </StrictMode>,
);
