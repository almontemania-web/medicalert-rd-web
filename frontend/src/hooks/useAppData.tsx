// Estado global de la app: sesión persistente y datos del titular obtenidos de la API.
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { api, guardarSesion, sesionGuardada } from "../services/api";
import type { AccesoQr, ContactoEmergencia, PerfilMedico, TokenQr, Usuario } from "../types";

interface AppData {
  usuario: Usuario | null;
  cargando: boolean;
  perfil: PerfilMedico | null;
  contactos: ContactoEmergencia[];
  token: TokenQr | null;
  accesos: AccesoQr[];
  entrar: (correo: string, contrasena: string) => Promise<Usuario>;
  registrar: (d: { cedula: string; nombre: string; apellido: string; correo: string; telefono: string; contrasena: string }) => Promise<void>;
  cerrarSesion: () => void;
  recargar: () => Promise<void>;
  guardarPerfil: (p: PerfilMedico) => Promise<void>;
  agregarContacto: (c: Omit<ContactoEmergencia, "idContacto">) => Promise<void>;
  editarContacto: (c: ContactoEmergencia) => Promise<void>;
  eliminarContacto: (id: number) => Promise<void>;
  regenerarToken: () => Promise<void>;
}

const Ctx = createContext<AppData | null>(null);

export function AppDataProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(() => sesionGuardada()?.usuario ?? null);
  const [cargando, setCargando] = useState(!!sesionGuardada());
  const [perfil, setPerfil] = useState<PerfilMedico | null>(null);
  const [contactos, setContactos] = useState<ContactoEmergencia[]>([]);
  const [token, setToken] = useState<TokenQr | null>(null);
  const [accesos, setAccesos] = useState<AccesoQr[]>([]);

  const limpiar = useCallback(() => {
    guardarSesion(null);
    setUsuario(null);
    setPerfil(null);
    setContactos([]);
    setToken(null);
    setAccesos([]);
  }, []);

  const recargar = useCallback(async () => {
    if (!sesionGuardada()) return;
    // «cargando» solo se activa en la carga inicial (lo pone el useState); las recargas
    // posteriores actualizan los datos sin desmontar la pantalla actual.
    try {
      const u = await api.yo();
      setUsuario(u);
      if (u.rol === "titular") {
        const [p, c, q] = await Promise.all([api.perfil(), api.contactos(), api.credencial()]);
        setPerfil(p);
        setContactos(c);
        setToken(q.token);
        setAccesos(q.accesos);
      }
    } catch {
      /* si la sesión expiró, el evento de abajo la cierra */
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    recargar();
    const expiro = () => limpiar();
    window.addEventListener("medicalert:sesion-expirada", expiro);
    return () => window.removeEventListener("medicalert:sesion-expirada", expiro);
  }, [recargar, limpiar]);

  const value: AppData = {
    usuario,
    cargando,
    perfil,
    contactos,
    token,
    accesos,
    entrar: async (correo, contrasena) => {
      const s = await api.login(correo, contrasena);
      setUsuario(s.usuario);
      await recargar();
      return s.usuario;
    },
    registrar: async (d) => {
      const s = await api.registrar(d);
      setUsuario(s.usuario);
      await recargar();
    },
    cerrarSesion: limpiar,
    recargar,
    guardarPerfil: async (p) => {
      setPerfil(await api.guardarPerfil(p));
      const q = await api.credencial();
      setToken(q.token);
      setAccesos(q.accesos);
    },
    agregarContacto: async (c) => {
      await api.crearContacto(c);
      setContactos(await api.contactos());
    },
    editarContacto: async (c) => {
      await api.editarContacto(c);
      setContactos(await api.contactos());
    },
    eliminarContacto: async (id) => {
      await api.eliminarContacto(id);
      setContactos((prev) => prev.filter((c) => c.idContacto !== id));
    },
    regenerarToken: async () => {
      const q = await api.credencial(true);
      setToken(q.token);
      setAccesos(q.accesos);
    },
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAppData(): AppData {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAppData debe usarse dentro de AppDataProvider");
  return v;
}

/** Perfil vacío para un titular que aún no ha completado sus datos. */
export const perfilVacio: PerfilMedico = {
  idPerfil: "",
  tipoSangre: "O+",
  fechaNacimiento: "",
  sexo: "F",
  sinAlergias: false,
  ars: "",
  numeroAfiliado: "",
  medicoTratante: "",
  telefonoMedico: "",
  donanteOrganos: false,
  notasEmergencia: "",
  mostrarArs: false,
  mostrarMedico: true,
  alergias: [],
  condiciones: [],
  medicamentos: [],
};
