import { StrictMode, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { HashRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppDataProvider, useAppData } from "./hooks/useAppData";
import { Login, Registro } from "./pages/Acceso";
import { ContactoFormulario, ContactosLista } from "./pages/Contactos";
import { Credencial, FichaEmergencia, Sos } from "./pages/Emergencia";
import { Panel } from "./pages/Panel";
import { PerfilDetalle, PerfilFormulario } from "./pages/Perfil";
import "./styles.css";

/** Protege las pantallas que requieren sesión iniciada. */
function Privada({ children }: { children: ReactNode }) {
  const { usuario } = useAppData();
  return usuario ? <>{children}</> : <Navigate to="/" replace />;
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AppDataProvider>
      <HashRouter>
        <Routes>
          <Route path="/" element={<Login />} />
          <Route path="/registro" element={<Registro />} />
          <Route path="/e/:token" element={<FichaEmergencia />} />
          <Route path="/panel" element={<Privada><Panel /></Privada>} />
          <Route path="/perfil" element={<Privada><PerfilDetalle /></Privada>} />
          <Route path="/perfil/editar" element={<Privada><PerfilFormulario /></Privada>} />
          <Route path="/contactos" element={<Privada><ContactosLista /></Privada>} />
          <Route path="/contactos/nuevo" element={<Privada><ContactoFormulario /></Privada>} />
          <Route path="/credencial" element={<Privada><Credencial /></Privada>} />
          <Route path="/sos" element={<Privada><Sos /></Privada>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </HashRouter>
    </AppDataProvider>
  </StrictMode>,
);
