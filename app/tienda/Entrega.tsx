"use client";

import { useState } from "react";
import { Falta } from "./Falta";

// Cómo recibe el cliente su pedido. La dirección y la ubicación van SOLO en el mensaje de WhatsApp:
// no se mandan al backend ni se guardan en nuestra base. El navegador recuerda la forma de entrega y la
// dirección escrita (no la ubicación del GPS) para el próximo pedido.

export type Gps = { lat: number; lng: number; precision: number };
export type Entrega = { modo: "" | "recojo" | "envio"; direccion: string; referencia: string; gps: Gps | null };
export const ENTREGA_VACIA: Entrega = { modo: "", direccion: "", referencia: "", gps: null };

const CLAVE = "kawii-entrega";

export function leerEntrega(): Entrega {
  try {
    const g: unknown = JSON.parse(localStorage.getItem(CLAVE) ?? "{}");
    if (g && typeof g === "object") {
      const { modo, direccion, referencia } = g as Record<string, unknown>;
      return {
        ...ENTREGA_VACIA,
        modo: modo === "recojo" || modo === "envio" ? modo : "",
        direccion: typeof direccion === "string" ? direccion.slice(0, 160) : "",
        referencia: typeof referencia === "string" ? referencia.slice(0, 120) : "",
      };
    }
  } catch {}
  return ENTREGA_VACIA;
}

export function guardarEntrega(e: Entrega) {
  try {
    localStorage.setItem(CLAVE, JSON.stringify({ modo: e.modo, direccion: e.direccion.trim(), referencia: e.referencia.trim() }));
  } catch {}
}

/** Líneas para el mensaje de WhatsApp. */
export function lineasEntrega(e: Entrega): string[] {
  if (e.modo === "recojo") return ["Entrega: recojo en tienda"];
  if (e.modo !== "envio") return [];
  const l = ["Entrega: envío a domicilio"];
  if (e.gps) l.push(`Ubicación: https://maps.google.com/?q=${e.gps.lat.toFixed(6)},${e.gps.lng.toFixed(6)}`);
  if (e.direccion.trim()) l.push(`Dirección: ${e.direccion.trim()}`);
  if (e.referencia.trim()) l.push(`Referencia: ${e.referencia.trim()}`);
  return l;
}

type Props = {
  valor: Entrega;
  onCambio: (e: Entrega) => void;
  avisos: { entrega?: string; direccion?: string };
  limpiar: (campo: "entrega" | "direccion") => void;
};

export function CamposEntrega({ valor: e, onCambio, avisos, limpiar }: Props) {
  const [buscando, setBuscando] = useState(false);
  const [errorGps, setErrorGps] = useState("");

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
        {opcion("envio", "Envío a domicilio", "Coordinamos por WhatsApp")}
      </div>
      <Falta campo="entrega" texto={avisos.entrega} />

      {e.modo === "envio" && (
        <div className="space-y-3 rounded-2xl bg-white/70 p-3">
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
              {buscando ? "Buscando tu ubicación…" : "Usar mi ubicación (rápido)"}
            </button>
          )}
          {errorGps && <p role="alert" className="text-sm font-semibold text-red-700">{errorGps}</p>}

          <label className="block text-sm font-semibold">
            {e.gps ? (
              <>
                Dirección <span className="font-normal text-k-ink/60">· opcional</span>
              </>
            ) : (
              "O escribe tu dirección"
            )}
            <input
              name="direccion"
              required={!e.gps}
              minLength={5}
              maxLength={160}
              autoComplete="street-address"
              placeholder="Av., jirón o calle, número, barrio"
              className="campo"
              value={e.direccion}
              aria-invalid={avisos.direccion ? true : undefined}
              aria-describedby={avisos.direccion ? "falta-direccion" : undefined}
              onChange={(ev) => {
                onCambio({ ...e, direccion: ev.target.value });
                limpiar("direccion");
              }}
            />
            <Falta campo="direccion" texto={avisos.direccion} />
          </label>
          <label className="block text-sm font-semibold">
            Referencia <span className="font-normal text-k-ink/60">· opcional</span>
            <input
              name="referencia"
              maxLength={120}
              placeholder="Ej.: puerta verde, frente al parque"
              className="campo"
              value={e.referencia}
              onChange={(ev) => onCambio({ ...e, referencia: ev.target.value })}
            />
          </label>
        </div>
      )}
    </fieldset>
  );
}
