// Contactos de emergencia: lista (HU-08) y formulario de alta.
import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Boton, CampoSelect, CampoTexto, Card, Estado, Pantalla } from "../components";
import { useAppData } from "../hooks/useAppData";
import { normalizarTelefono, reglas } from "../services/validaciones";

export function ContactosLista() {
  const { contactos, eliminarContacto } = useAppData();
  const navigate = useNavigate();
  const lleno = contactos.length >= 5;
  return (
    <Pantalla titulo="Contactos de emergencia">
      <p className="tenue">Recibirán tu alerta SOS en este orden de prioridad. Máximo 5.</p>
      {contactos.map((c) => (
        <Card key={c.idContacto}>
          <div className="contacto">
            <span className="prioridad">{c.prioridad}</span>
            <span className="contacto-datos">
              <b>{c.nombre}</b>
              <small>{c.parentesco} · {c.telefono}</small>
            </span>
            <a className="btn-icono" href={`tel:${c.telefono}`} aria-label={`Llamar a ${c.nombre}`}>☎</a>
            <button className="quitar" aria-label={`Eliminar ${c.nombre}`} onClick={() => eliminarContacto(c.idContacto)}>✕</button>
          </div>
        </Card>
      ))}
      {contactos.length === 0 && <Card><p className="tenue">Aún no tienes contactos.</p></Card>}
      <Boton disabled={lleno} onClick={() => navigate("/contactos/nuevo")}>+ Agregar contacto</Boton>
      {lleno && <Estado tipo="alerta">Llegaste al límite de 5 contactos</Estado>}
    </Pantalla>
  );
}

export function ContactoFormulario() {
  const { contactos, agregarContacto } = useAppData();
  const navigate = useNavigate();
  const libres = [1, 2, 3, 4, 5].filter((p) => !contactos.some((c) => c.prioridad === p));
  const [f, setF] = useState({ nombre: "", parentesco: "", telefono: "", prioridad: String(libres[0] ?? 1) });
  const [errores, setErrores] = useState<Record<string, string>>({});

  function enviar(e: FormEvent) {
    e.preventDefault();
    const telefono = normalizarTelefono(f.telefono);
    const err = {
      nombre: reglas.requerido(f.nombre),
      parentesco: reglas.requerido(f.parentesco),
      telefono: reglas.telefono(telefono),
      prioridad: libres.includes(Number(f.prioridad)) ? "" : "Esa prioridad ya está ocupada.",
    };
    setErrores(err);
    if (Object.values(err).some(Boolean)) return;
    agregarContacto({ nombre: f.nombre.trim(), parentesco: f.parentesco, telefono, prioridad: Number(f.prioridad) });
    navigate("/contactos");
  }

  return (
    <Pantalla titulo="Nuevo contacto" volver tabs={false}>
      <form className="card" onSubmit={enviar} noValidate>
        <CampoTexto etiqueta="Nombre completo" required value={f.nombre} onChange={(e) => setF({ ...f, nombre: e.target.value })} error={errores.nombre} />
        <CampoSelect
          etiqueta="Parentesco"
          required
          value={f.parentesco}
          onChange={(e) => setF({ ...f, parentesco: e.target.value })}
          error={errores.parentesco}
          opciones={[{ valor: "", texto: "Selecciona…" }, ...["Padre", "Madre", "Hijo", "Hija", "Esposo", "Esposa", "Hermano", "Hermana", "Amigo", "Otro"].map((p) => ({ valor: p, texto: p }))]}
        />
        <CampoTexto etiqueta="Teléfono" type="tel" required value={f.telefono} onChange={(e) => setF({ ...f, telefono: e.target.value })} error={errores.telefono} ayuda="Ej.: 829-555-0302" />
        <CampoSelect etiqueta="Prioridad" required value={f.prioridad} onChange={(e) => setF({ ...f, prioridad: e.target.value })} error={errores.prioridad} opciones={libres.map((p) => ({ valor: String(p), texto: `${p}${p === 1 ? " (principal)" : ""}` }))} />
        <Boton type="submit">Guardar contacto</Boton>
      </form>
    </Pantalla>
  );
}
