// Estado global del prototipo (sesión, perfil, contactos y credencial QR).
import { createContext, useContext, useState, type ReactNode } from "react";
import type { ContactoEmergencia, PerfilMedico, TokenQr, Usuario } from "../types";
import { contactosPrueba, perfilPrueba, tokenPrueba, usuarioPrueba } from "../services/datosPrueba";

interface AppData {
  usuario: Usuario | null;
  perfil: PerfilMedico;
  contactos: ContactoEmergencia[];
  token: TokenQr;
  iniciarSesion: (correo: string) => void;
  cerrarSesion: () => void;
  guardarPerfil: (p: PerfilMedico) => void;
  agregarContacto: (c: Omit<ContactoEmergencia, "idContacto">) => void;
  eliminarContacto: (id: number) => void;
  regenerarToken: () => void;
}

const Ctx = createContext<AppData | null>(null);

function nuevoToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function AppDataProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [perfil, setPerfil] = useState<PerfilMedico>(perfilPrueba);
  const [contactos, setContactos] = useState<ContactoEmergencia[]>(contactosPrueba);
  const [token, setToken] = useState<TokenQr>(tokenPrueba);

  const value: AppData = {
    usuario,
    perfil,
    contactos,
    token,
    iniciarSesion: (correo) => setUsuario({ ...usuarioPrueba, correo }),
    cerrarSesion: () => setUsuario(null),
    guardarPerfil: setPerfil,
    agregarContacto: (c) =>
      setContactos((prev) =>
        [...prev, { ...c, idContacto: Math.max(0, ...prev.map((x) => x.idContacto)) + 1 }].sort(
          (a, b) => a.prioridad - b.prioridad,
        ),
      ),
    eliminarContacto: (id) => setContactos((prev) => prev.filter((c) => c.idContacto !== id)),
    regenerarToken: () =>
      setToken((t) => ({ idToken: t.idToken + 1, token: nuevoToken(), activo: true, fechaCreacion: new Date().toISOString().slice(0, 10) })),
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAppData(): AppData {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAppData debe usarse dentro de AppDataProvider");
  return v;
}
