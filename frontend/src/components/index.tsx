// Componentes reutilizables de la interfaz.
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from "react";
import { NavLink, useNavigate } from "react-router-dom";

/** Barra superior con título y botón opcional para volver. */
export function AppBar({ titulo, volver, accion }: { titulo: string; volver?: boolean; accion?: ReactNode }) {
  const navigate = useNavigate();
  return (
    <header className="appbar">
      {volver ? (
        <button className="appbar-back" aria-label="Volver" onClick={() => navigate(-1)}>
          ‹
        </button>
      ) : (
        <span className="appbar-logo" aria-hidden>
          ✚
        </span>
      )}
      <h1>{titulo}</h1>
      <div className="appbar-accion">{accion}</div>
    </header>
  );
}

/** Tarjeta para mostrar un elemento o un grupo de datos. */
export function Card({ titulo, children, onClick, extra }: { titulo?: string; children: ReactNode; onClick?: () => void; extra?: ReactNode }) {
  return (
    <section className={"card" + (onClick ? " card-click" : "")} onClick={onClick}>
      {(titulo || extra) && (
        <div className="card-head">
          {titulo && <h2>{titulo}</h2>}
          {extra}
        </div>
      )}
      {children}
    </section>
  );
}

/** Botón principal (y variantes secundaria y peligro). */
export function Boton({ variante = "primario", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variante?: "primario" | "secundario" | "peligro" }) {
  return <button {...props} className={`btn btn-${variante} ${props.className ?? ""}`} />;
}

/** Campo de texto con etiqueta y mensaje de validación. */
export function CampoTexto({ etiqueta, error, ayuda, ...props }: InputHTMLAttributes<HTMLInputElement> & { etiqueta: string; error?: string; ayuda?: string }) {
  return (
    <label className="campo">
      <span>
        {etiqueta}
        {props.required && <b className="req"> *</b>}
      </span>
      <input {...props} aria-invalid={!!error} className={error ? "invalido" : ""} />
      {error ? <small className="error">{error}</small> : ayuda && <small className="ayuda">{ayuda}</small>}
    </label>
  );
}

/** Lista desplegable con etiqueta. */
export function CampoSelect({ etiqueta, opciones, error, ...props }: SelectHTMLAttributes<HTMLSelectElement> & { etiqueta: string; opciones: { valor: string; texto: string }[]; error?: string }) {
  return (
    <label className="campo">
      <span>
        {etiqueta}
        {props.required && <b className="req"> *</b>}
      </span>
      <select {...props} className={error ? "invalido" : ""}>
        {opciones.map((o) => (
          <option key={o.valor} value={o.valor}>
            {o.texto}
          </option>
        ))}
      </select>
      {error && <small className="error">{error}</small>}
    </label>
  );
}

/** Indicador de estado (activo, severidad, verificado, etc.). */
export function Estado({ tipo, children }: { tipo: "ok" | "alerta" | "peligro" | "neutro"; children: ReactNode }) {
  return <span className={`estado estado-${tipo}`}>{children}</span>;
}

/** Barra de pestañas inferior para la navegación principal. */
export function TabsInferiores() {
  const tabs = [
    { a: "/panel", icono: "⌂", texto: "Inicio" },
    { a: "/perfil", icono: "♥", texto: "Perfil" },
    { a: "/contactos", icono: "☎", texto: "Contactos" },
    { a: "/credencial", icono: "▣", texto: "Mi QR" },
  ];
  return (
    <nav className="tabs">
      {tabs.map((t) => (
        <NavLink key={t.a} to={t.a} className={({ isActive }) => (isActive ? "activa" : "")}>
          <span aria-hidden>{t.icono}</span>
          {t.texto}
        </NavLink>
      ))}
    </nav>
  );
}

/** Contenedor de pantalla con barra superior y pestañas. */
export function Pantalla({ titulo, volver, accion, tabs = true, children }: { titulo: string; volver?: boolean; accion?: ReactNode; tabs?: boolean; children: ReactNode }) {
  return (
    <div className="pantalla">
      <AppBar titulo={titulo} volver={volver} accion={accion} />
      <main className="contenido">{children}</main>
      {tabs && <TabsInferiores />}
    </div>
  );
}

/** Mensaje de error, éxito o información. */
export function Aviso({ tipo = "error", children }: { tipo?: "error" | "ok" | "info"; children: ReactNode }) {
  if (!children) return null;
  return <div className={`aviso aviso-${tipo}`} role={tipo === "error" ? "alert" : "status"}>{children}</div>;
}

/** Indicador de carga. */
export function Cargando({ texto = "Cargando…" }: { texto?: string }) {
  return <div className="cargando" role="status"><span className="spinner" aria-hidden />{texto}</div>;
}
