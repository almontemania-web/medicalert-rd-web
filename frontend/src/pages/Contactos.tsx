// Contactos de emergencia: lista (HU-08), alta y edición (HU-11).
import { useState, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Aviso, Boton, CampoSelect, CampoTexto, Card, Estado, Pantalla } from "../components";
import { useAppData } from "../hooks/useAppData";
import { normalizarTelefono, reglas } from "../services/validaciones";

export function ContactosLista() {
  const { contactos, eliminarContacto } = useAppData();
  const navigate = useNavigate();
  const [confirmar, setConfirmar] = useState<number | null>(null);
  const [error, setError] = useState("");
  const lleno = contactos.length >= 5;

  async function eliminar(id: number) {
    setError("");
    try {
      await eliminarContacto(id);
    } catch (e) {
      setError((e as Error).message);
    }
    setConfirmar(null);
  }

  return (
    <Pantalla titulo="Contactos de emergencia">
      <p className="tenue">Recibirán tu alerta SOS en este orden de prioridad. Máximo 5.</p>
      <Aviso>{error}</Aviso>
      {contactos.map((c) => (
        <Card key={c.idContacto}>
          <div className="contacto">
            <span className="prioridad">{c.prioridad}</span>
            <span className="contacto-datos" onClick={() => navigate(`/contactos/${c.idContacto}`)} style={{ cursor: "pointer" }}>
              <b>{c.nombre}</b>
              <small>{c.parentesco} · {c.telefono}</small>
            </span>
            <a className="btn-icono" href={`tel:${c.telefono}`} aria-label={`Llamar a ${c.nombre}`}>☎</a>
            <button className="btn-icono" aria-label={`Editar ${c.nombre}`} onClick={() => navigate(`/contactos/${c.idContacto}`)}>✎</button>
            <button className="quitar" aria-label={`Eliminar ${c.nombre}`} onClick={() => setConfirmar(c.idContacto)}>✕</button>
          </div>
          {confirmar === c.idContacto && (
            <div className="fila">
              <Boton variante="secundario" onClick={() => setConfirmar(null)}>Cancelar</Boton>
              <Boton variante="peligro" onClick={() => eliminar(c.idContacto)}>Eliminar</Boton>
            </div>
          )}
        </Card>
      ))}
      {contactos.length === 0 && <Card><p className="tenue">Aún no tienes contactos. Agrega al menos uno para la alerta SOS.</p></Card>}
      <Boton disabled={lleno} onClick={() => navigate("/contactos/nuevo")}>+ Agregar contacto</Boton>
      {lleno && <Estado tipo="alerta">Llegaste al límite de 5 contactos</Estado>}
    </Pantalla>
  );
}

const PARENTESCOS = ["Padre", "Madre", "Hijo", "Hija", "Esposo", "Esposa", "Hermano", "Hermana", "Amigo", "Amiga", "Otro"];

export function ContactoFormulario() {
  const { id } = useParams();
  const { contactos, agregarContacto, editarContacto } = useAppData();
  const navigate = useNavigate();
  const existente = id ? contactos.find((c) => c.idContacto === Number(id)) : undefined;
  const ocupadas = contactos.filter((c) => c.idContacto !== existente?.idContacto).map((c) => c.prioridad);
  const libres = [1, 2, 3, 4, 5].filter((p) => !ocupadas.includes(p));
  const [f, setF] = useState({
    nombre: existente?.nombre ?? "",
    parentesco: existente?.parentesco ?? "",
    telefono: existente?.telefono ?? "",
    prioridad: String(existente?.prioridad ?? libres[0] ?? 1),
  });
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [errorApi, setErrorApi] = useState("");
  const [enviando, setEnviando] = useState(false);

  if (id && !existente) {
    return (
      <Pantalla titulo="Contacto" volver tabs={false}>
        <Aviso>Ese contacto no existe.</Aviso>
      </Pantalla>
    );
  }

  async function enviar(e: FormEvent) {
    e.preventDefault();
    const telefono = normalizarTelefono(f.telefono);
    const err = {
      nombre: reglas.requerido(f.nombre),
      parentesco: reglas.requerido(f.parentesco),
      telefono: reglas.telefono(telefono),
      prioridad: libres.includes(Number(f.prioridad)) ? "" : "Esa prioridad ya está ocupada.",
    };
    setErrores(err);
    setErrorApi("");
    if (Object.values(err).some(Boolean)) return;
    setEnviando(true);
    try {
      const datos = { nombre: f.nombre.trim(), parentesco: f.parentesco, telefono, prioridad: Number(f.prioridad) };
      if (existente) await editarContacto({ ...datos, idContacto: existente.idContacto });
      else await agregarContacto(datos);
      navigate("/contactos");
    } catch (e) {
      setErrorApi((e as Error).message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Pantalla titulo={existente ? "Editar contacto" : "Nuevo contacto"} volver tabs={false}>
      <form className="card" onSubmit={enviar} noValidate>
        <Aviso>{errorApi}</Aviso>
        <CampoTexto etiqueta="Nombre completo" required value={f.nombre} onChange={(e) => setF({ ...f, nombre: e.target.value })} error={errores.nombre} />
        <CampoSelect
          etiqueta="Parentesco"
          required
          value={f.parentesco}
          onChange={(e) => setF({ ...f, parentesco: e.target.value })}
          error={errores.parentesco}
          opciones={[{ valor: "", texto: "Selecciona…" }, ...PARENTESCOS.map((p) => ({ valor: p, texto: p }))]}
        />
        <CampoTexto etiqueta="Teléfono" type="tel" required value={f.telefono} onChange={(e) => setF({ ...f, telefono: e.target.value })} error={errores.telefono} ayuda="Ej.: 829-555-0302" />
        <CampoSelect etiqueta="Prioridad" required value={f.prioridad} onChange={(e) => setF({ ...f, prioridad: e.target.value })} error={errores.prioridad} opciones={libres.map((p) => ({ valor: String(p), texto: `${p}${p === 1 ? " (principal)" : ""}` }))} />
        <Boton type="submit" disabled={enviando}>{enviando ? "Guardando…" : "Guardar contacto"}</Boton>
      </form>
    </Pantalla>
  );
}
