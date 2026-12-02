"use client";

import { Falta } from "./Falta";
import UBIGEO from "./ubigeo.json";

// Cómo recibe el cliente su pedido: recojo en tienda o envío a cualquier parte del Perú.
// Para el envío solo se pide el destino (departamento, provincia y distrito, para elegir); la dirección se
// coordina por WhatsApp. El destino va SOLO en el mensaje: no se manda al backend. El navegador lo recuerda
// para el próximo pedido.
//
// ubigeo.json: 25 departamentos, 196 provincias y 1891 distritos (códigos INEI). Nombres de la lista de 2016
// (github.com/ernestorivero/Ubigeo-Peru) más los 17 distritos creados después (github.com/jmcastagnetto/
// ubigeo-peru-aumentado). Si se crea un distrito nuevo, se agrega a mano en su provincia.

type Arbol = Record<string, Record<string, string[]>>;
const ARBOL = UBIGEO as Arbol;
const orden = (a: string, b: string) => a.localeCompare(b, "es");

export const DEPARTAMENTOS = Object.keys(ARBOL).sort(orden);
const provinciasDe = (d: string) => Object.keys(ARBOL[d] ?? {}).sort(orden);
const distritosDe = (d: string, p: string) => [...(ARBOL[d]?.[p] ?? [])].sort(orden);

export type Entrega = {
  modo: "" | "recojo" | "envio";
  departamento: string;
  provincia: string;
  distrito: string;
};
export const ENTREGA_VACIA: Entrega = { modo: "", departamento: "", provincia: "", distrito: "" };

const CLAVE = "kawii-entrega";

/** Solo deja lo que existe en la lista: lo guardado de antes (o mal escrito) se descarta. */
function validar(e: Entrega): Entrega {
  const departamento = ARBOL[e.departamento] ? e.departamento : "";
  const provincia = departamento && ARBOL[departamento][e.provincia] ? e.provincia : "";
  const distrito = provincia && ARBOL[departamento][provincia].includes(e.distrito) ? e.distrito : "";
  return { modo: e.modo, departamento, provincia, distrito };
}

export function leerEntrega(): Entrega {
  try {
    const g: unknown = JSON.parse(localStorage.getItem(CLAVE) ?? "{}");
    if (g && typeof g === "object") {
      const r = g as Record<string, unknown>;
      const t = (v: unknown) => (typeof v === "string" ? v : "");
      return validar({
        modo: r.modo === "recojo" || r.modo === "envio" ? r.modo : "",
        departamento: t(r.departamento),
        provincia: t(r.provincia),
        distrito: t(r.distrito),
      });
    }
  } catch {}
  return ENTREGA_VACIA;
}

export function guardarEntrega(e: Entrega) {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(validar(e)));
  } catch {}
}

/** Líneas para el mensaje de WhatsApp. */
export function lineasEntrega(e: Entrega): string[] {
  if (e.modo === "recojo") return ["Entrega: recojo en tienda"];
  if (e.modo !== "envio") return [];
  return ["Entrega: envío", `Destino: ${[e.distrito, e.provincia, e.departamento].filter(Boolean).join(", ")}`];
}

type CampoEntrega = "entrega" | "departamento" | "provincia" | "distrito";

type Props = {
  valor: Entrega;
  onCambio: (e: Entrega) => void;
  avisos: Partial<Record<CampoEntrega, string>>;
  limpiar: (campo: CampoEntrega) => void;
};

/** Si hay una sola opción (p. ej. Callao), se elige sola. */
const unica = (lista: string[]) => (lista.length === 1 ? lista[0] : "");

export function CamposEntrega({ valor: e, onCambio, avisos, limpiar }: Props) {
  const ayuda = (c: CampoEntrega) =>
    avisos[c] ? { "aria-invalid": true as const, "aria-describedby": `falta-${c}` } : {};

  const provincias = e.departamento ? provinciasDe(e.departamento) : [];
  const distritos = e.provincia ? distritosDe(e.departamento, e.provincia) : [];

  const elegirDepartamento = (departamento: string) => {
    const provincia = departamento ? unica(provinciasDe(departamento)) : "";
    const distrito = provincia ? unica(distritosDe(departamento, provincia)) : "";
    onCambio({ ...e, departamento, provincia, distrito });
    limpiar("departamento");
  };
  const elegirProvincia = (provincia: string) => {
    const distrito = provincia ? unica(distritosDe(e.departamento, provincia)) : "";
    onCambio({ ...e, provincia, distrito });
    limpiar("provincia");
  };
  const elegirDistrito = (distrito: string) => {
    onCambio({ ...e, distrito });
    limpiar("distrito");
  };

  const opcion = (modo: "recojo" | "envio", titulo: string, detalle: string) => (
    <label className={`entrega-opcion ${e.modo === modo ? "elegida" : ""}`}>
      <input
        type="radio"
        name="entrega"
        value={modo}
        required
        checked={e.modo === modo}
        onChange={() => {
          onCambio({ ...e, modo });
          limpiar("entrega");
        }}
        className="sr-only"
        aria-describedby={avisos.entrega ? "falta-entrega" : undefined}
      />
      <span className="font-bold">{titulo}</span>
      <span className="text-xs text-k-ink/65">{detalle}</span>
    </label>
  );

  const lista = (
    campo: "departamento" | "provincia" | "distrito",
    titulo: string,
    opciones: string[],
    valor: string,
    onElegir: (v: string) => void,
    vacio: string,
  ) => (
    <label className="block text-sm font-semibold">
      {titulo}
      <select
        name={campo}
        required
        disabled={opciones.length === 0}
        className="campo disabled:opacity-60"
        value={valor}
        {...ayuda(campo)}
        onChange={(ev) => onElegir(ev.target.value)}
      >
        <option value="">{opciones.length ? "Elige…" : vacio}</option>
        {opciones.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
      <Falta campo={campo} texto={avisos[campo]} />
    </label>
  );

  return (
    <fieldset className="space-y-3">
      <legend className="mb-1.5 text-sm font-semibold">¿Cómo lo recibes?</legend>
      <div className="grid grid-cols-2 gap-2">
        {opcion("recojo", "Recojo en tienda", "Sin costo de envío")}
        {opcion("envio", "Envío a todo el Perú", "Te avisamos el costo")}
      </div>
      <Falta campo="entrega" texto={avisos.entrega} />

      {e.modo === "envio" && (
        <div className="grid gap-3 rounded-2xl bg-white/70 p-3">
          {lista("departamento", "Departamento", DEPARTAMENTOS, e.departamento, elegirDepartamento, "Elige…")}
          {lista("provincia", "Provincia", provincias, e.provincia, elegirProvincia, "Primero el departamento")}
          {lista("distrito", "Distrito", distritos, e.distrito, elegirDistrito, "Primero la provincia")}
        </div>
      )}
    </fieldset>
  );
}
