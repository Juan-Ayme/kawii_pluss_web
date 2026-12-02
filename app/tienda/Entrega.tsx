"use client";

import { useState } from "react";
import { Falta } from "./Falta";

// Cómo recibe el cliente su pedido: recojo en tienda o envío a cualquier parte del Perú.
// El destino, la dirección y la ubicación van SOLO en el mensaje de WhatsApp: no se mandan al backend ni se
// guardan en nuestra base. El navegador recuerda lo escrito (no la ubicación del GPS) para el próximo pedido.

export const DEPARTAMENTOS = [
  "Amazonas", "Áncash", "Apurímac", "Arequipa", "Ayacucho", "Cajamarca", "Callao", "Cusco", "Huancavelica",
  "Huánuco", "Ica", "Junín", "La Libertad", "Lambayeque", "Lima", "Loreto", "Madre de Dios", "Moquegua",
  "Pasco", "Piura", "Puno", "San Martín", "Tacna", "Tumbes", "Ucayali",
] as const;

export const AGENCIAS = ["Shalom", "Olva Courier", "Marvisur", "Otra"] as const;

export type Gps = { lat: number; lng: number; precision: number };
export type Entrega = {
  modo: "" | "recojo" | "envio";
  departamento: string;
  ciudad: string;
  direccion: string;
  referencia: string;
  agencia: string;
  gps: Gps | null;
};
export const ENTREGA_VACIA: Entrega = {
  modo: "", departamento: "", ciudad: "", direccion: "", referencia: "", agencia: "", gps: null,
};

const CLAVE = "kawii-entrega";
const texto = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");

export function leerEntrega(): Entrega {
  try {
    const g: unknown = JSON.parse(localStorage.getItem(CLAVE) ?? "{}");
    if (g && typeof g === "object") {
      const r = g as Record<string, unknown>;
      return {
        ...ENTREGA_VACIA,
        modo: r.modo === "recojo" || r.modo === "envio" ? r.modo : "",
        departamento: (DEPARTAMENTOS as readonly string[]).includes(r.departamento as string) ? (r.departamento as string) : "",
        ciudad: texto(r.ciudad, 80),
        direccion: texto(r.direccion, 160),
        referencia: texto(r.referencia, 120),
        agencia: (AGENCIAS as readonly string[]).includes(r.agencia as string) ? (r.agencia as string) : "",
      };
    }
  } catch {}
  return ENTREGA_VACIA;
}

export function guardarEntrega(e: Entrega) {
  try {
    const { modo, departamento, ciudad, direccion, referencia, agencia } = e;
    localStorage.setItem(
      CLAVE,
      JSON.stringify({ modo, departamento, ciudad: ciudad.trim(), direccion: direccion.trim(), referencia: referencia.trim(), agencia }),
    );
  } catch {}
}

/** Líneas para el mensaje de WhatsApp. */
export function lineasEntrega(e: Entrega): string[] {
  if (e.modo === "recojo") return ["Entrega: recojo en tienda"];
  if (e.modo !== "envio") return [];
  const l = ["Entrega: envío", `Destino: ${[e.ciudad.trim(), e.departamento].filter(Boolean).join(", ")}`];
  if (e.direccion.trim()) l.push(`Dirección: ${e.direccion.trim()}`);
  if (e.gps) l.push(`Ubicación: https://maps.google.com/?q=${e.gps.lat.toFixed(6)},${e.gps.lng.toFixed(6)}`);
  if (e.referencia.trim()) l.push(`Referencia: ${e.referencia.trim()}`);
  if (e.agencia) l.push(`Agencia: ${e.agencia}`);
  return l;
}

type CampoEntrega = "entrega" | "departamento" | "ciudad" | "direccion";

type Props = {
  valor: Entrega;
  onCambio: (e: Entrega) => void;
  avisos: Partial<Record<CampoEntrega, string>>;
  limpiar: (campo: CampoEntrega) => void;
};

export function CamposEntrega({ valor: e, onCambio, avisos, limpiar }: Props) {
  const [buscando, setBuscando] = useState(false);
  const [errorGps, setErrorGps] = useState("");
  const ayuda = (c: CampoEntrega) =>
    avisos[c] ? { "aria-invalid": true as const, "aria-describedby": `falta-${c}` } : {};

  const ubicar = () => {
    setErrorGps("");
    if (!("geolocation" in navigator)) {
      setErrorGps("Tu navegador no permite usar la ubicación. Escribe tu dirección.");
      return;
    }
    setBuscando(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setBuscando(false);
        limpiar("direccion");
        onCambio({
          ...e,
          gps: { lat: pos.coords.latitude, lng: pos.coords.longitude, precision: Math.round(pos.coords.accuracy) },
        });
      },
      (err) => {
        setBuscando(false);
        setErrorGps(
          err.code === err.PERMISSION_DENIED
            ? "No diste permiso para usar tu ubicación. Puedes escribir tu dirección."
            : "No pudimos ubicarte. Inténtalo otra vez o escribe tu dirección.",
        );
      },
      { enableHighAccuracy: true, timeout: 15_000, maximumAge: 60_000 },
    );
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

  return (
    <fieldset className="space-y-3">
      <legend className="mb-1.5 text-sm font-semibold">¿Cómo lo recibes?</legend>
      <div className="grid grid-cols-2 gap-2">
        {opcion("recojo", "Recojo en tienda", "Sin costo de envío")}
        {opcion("envio", "Envío a todo el Perú", "Te avisamos el costo")}
      </div>
      <Falta campo="entrega" texto={avisos.entrega} />

      {e.modo === "envio" && (
        <div className="space-y-3 rounded-2xl bg-white/70 p-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm font-semibold">
              Departamento
              <select
                name="departamento"
                required
                className="campo"
                value={e.departamento}
                {...ayuda("departamento")}
                onChange={(ev) => {
                  onCambio({ ...e, departamento: ev.target.value });
                  limpiar("departamento");
                }}
              >
                <option value="">Elige…</option>
                {DEPARTAMENTOS.map((d) => (
                  <option key={d}>{d}</option>
                ))}
              </select>
              <Falta campo="departamento" texto={avisos.departamento} />
            </label>
            <label className="block text-sm font-semibold">
              Provincia o distrito
              <input
                name="ciudad"
                required
                minLength={3}
                maxLength={80}
                autoComplete="address-level2"
                placeholder="Ej.: Huamanga"
                className="campo"
                value={e.ciudad}
                {...ayuda("ciudad")}
                onChange={(ev) => {
                  onCambio({ ...e, ciudad: ev.target.value });
                  limpiar("ciudad");
                }}
              />
              <Falta campo="ciudad" texto={avisos.ciudad} />
            </label>
          </div>

          <label className="block text-sm font-semibold">
            Dirección {e.gps && <span className="font-normal text-k-ink/60">· opcional</span>}
            <input
              name="direccion"
              required={!e.gps}
              minLength={5}
              maxLength={160}
              autoComplete="street-address"
              placeholder="Av., jirón o calle y número (o la agencia donde recoges)"
              className="campo"
              value={e.direccion}
              {...ayuda("direccion")}
              onChange={(ev) => {
                onCambio({ ...e, direccion: ev.target.value });
                limpiar("direccion");
              }}
            />
            <Falta campo="direccion" texto={avisos.direccion} />
          </label>

          {e.gps ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-green-50 px-3 py-2 text-sm">
              <span className="font-semibold text-k-green">
                ✓ Ubicación lista <span className="font-normal text-k-ink/60">(±{e.gps.precision} m)</span>
              </span>
              <span className="flex gap-3">
                <a
                  className="font-semibold text-k-orange underline"
                  href={`https://maps.google.com/?q=${e.gps.lat},${e.gps.lng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Ver en el mapa
                </a>
                <button type="button" className="font-semibold text-k-ink/60 underline" onClick={() => onCambio({ ...e, gps: null })}>
                  Quitar
                </button>
              </span>
            </div>
          ) : (
            <button type="button" className="btn-ubicacion" onClick={ubicar} disabled={buscando}>
              <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21Z" />
                <circle cx="12" cy="9.5" r="2.5" />
              </svg>
              {buscando ? "Buscando tu ubicación…" : "O usa tu ubicación (rápido)"}
            </button>
          )}
          {errorGps && <p role="alert" className="text-sm font-semibold text-red-700">{errorGps}</p>}

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm font-semibold">
              Referencia <span className="font-normal text-k-ink/60">· opcional</span>
              <input
                name="referencia"
                maxLength={120}
                placeholder="Ej.: frente al parque"
                className="campo"
                value={e.referencia}
                onChange={(ev) => onCambio({ ...e, referencia: ev.target.value })}
              />
            </label>
            <label className="block text-sm font-semibold">
              Agencia <span className="font-normal text-k-ink/60">· opcional</span>
              <select
                name="agencia"
                className="campo"
                value={e.agencia}
                onChange={(ev) => onCambio({ ...e, agencia: ev.target.value })}
              >
                <option value="">Me da igual</option>
                {AGENCIAS.map((a) => (
                  <option key={a}>{a}</option>
                ))}
              </select>
            </label>
          </div>
        </div>
      )}
    </fieldset>
  );
}
