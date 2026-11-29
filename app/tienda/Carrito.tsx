"use client";

import { createContext, useContext, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { SITE } from "../site";
import { SocialIcons } from "../components/Icons";
import { claveDe, CUALQUIERA, eligeColor, nombresColores } from "./colores";
import { MAX_UNIDADES as MAX, mayorDe, nombreVariante, precioUnidad, soles, type Producto, type Variante } from "./tipos";

// En el navegador solo se guarda {clave: cantidad}; la clave es el SKU y su color (ver claveDe). Nombre, precio y foto salen siempre del
// catálogo vigente, así un carrito viejo nunca muestra un precio desactualizado.
type Cantidades = Record<string, number>;
const CLAVE = "kawii-carrito";
const VACIO: Cantidades = {};
let memoria: Cantidades | null = null;
const oyentes = new Set<() => void>();

function leer(): Cantidades {
  if (memoria) return memoria;
  const limpio: Cantidades = {};
  try {
    const guardado: unknown = JSON.parse(localStorage.getItem(CLAVE) ?? "{}");
    if (guardado && typeof guardado === "object") {
      for (const [id, n] of Object.entries(guardado)) {
        if (Number.isInteger(n) && n > 0) limpio[id] = Math.min(n, MAX);
      }
    }
  } catch {
    // Sin almacenamiento (modo privado) o dato dañado: el carrito vive en memoria.
  }
  memoria = limpio;
  return limpio;
}

function guardar(c: Cantidades) {
  memoria = c;
  try {
    localStorage.setItem(CLAVE, JSON.stringify(c));
  } catch {}
  oyentes.forEach((f) => f());
}

function suscribir(f: () => void) {
  const otraPestana = (e: StorageEvent) => {
    if (e.key !== CLAVE) return;
    memoria = null;
    f();
  };
  oyentes.add(f);
  window.addEventListener("storage", otraPestana);
  return () => {
    oyentes.delete(f);
    window.removeEventListener("storage", otraPestana);
  };
}

function fijar(id: string, n: number) {
  const c = { ...leer() };
  if (n > 0) c[id] = Math.min(n, MAX);
  else delete c[id];
  guardar(c);
}

/** Claves del carrito que puede tener un SKU: sin color elegido y una por cada color. */
const opcionesDe = (v: Variante) => [CUALQUIERA, ...(eligeColor(v) ? v.colores : [])];
/** Unidades del SKU en el carrito, sumando sus colores: con ellas se decide el precio por mayor. */
const sumarSku = (c: Cantidades, v: Variante) => opcionesDe(v).reduce((s, o) => s + (c[claveDe(v.id, o)] ?? 0), 0);

type Ctx = { productos: Producto[]; unidades: number; unidadesDe: (v: Variante) => number; agregar: (clave: string, nombre: string, cantidad?: number) => void; fijar: (clave: string, n: number) => void; abrir: () => void };
const Contexto = createContext<Ctx | null>(null);

export function useTienda() {
  const c = useContext(Contexto);
  if (!c) throw new Error("useTienda fuera de CarritoProvider");
  return c;
}

export function CarritoProvider({ productos, children }: { productos: Producto[]; children: React.ReactNode }) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const cantidades = useSyncExternalStore(suscribir, leer, () => VACIO);

  const lineas = useMemo(
    () =>
      productos.flatMap((p) =>
        p.variantes.flatMap((v, i) => {
          const nombre = p.variantes.length > 1 || v.nombre ? `${p.nombre} - ${nombreVariante(v, i)}` : p.nombre;
          const nombres = nombresColores(v.colores);
          const opciones = opcionesDe(v);
          const delSku = sumarSku(cantidades, v);
          const unidad = precioUnidad(v, delSku);
          const mayor = mayorDe(v);
          return opciones.flatMap((c) => {
            const id = claveDe(v.id, c);
            const n = cantidades[id];
            if (!n) return [];
            const color = eligeColor(v)
              ? { hex: c === CUALQUIERA ? null : c, nombre: nombres.get(c) ?? "Cualquiera" }
              : null;
            const esMayor = unidad < v.precio;
            const faltan = mayor && !esMayor ? mayor.desde - delSku : 0;
            return [{ id, n, nombre, color, sku: v.sku, precio: unidad, normal: v.precio, mayor: mayor?.precio, esMayor, faltan, thumb: (v.fotos[0] ?? p.foto).thumb }];
          });
        }),
      ),
    [productos, cantidades],
  );
  const unidades = lineas.reduce((s, l) => s + l.n, 0);
  const total = lineas.reduce((s, l) => s + l.n * l.precio, 0);
  const ahorro = lineas.reduce((s, l) => s + l.n * (l.normal - l.precio), 0);

  const abrir = () => dialogo.current?.showModal();
  const cerrar = () => dialogo.current?.close();
  const [aviso, setAviso] = useState("");
  const agregar = (id: string, nombre: string, cantidad = 1) => {
    const n = Math.min((leer()[id] ?? 0) + cantidad, MAX);
    fijar(id, n);
    setAviso(`${nombre} agregado a tu pedido. Cantidad: ${n}`); // para lectores de pantalla
  };

  const pedir = () => {
    const msg = [
      `¡Hola ${SITE.name}! 👋 Quiero hacer este pedido:`,
      ...lineas.map((l) => `• ${l.n} x ${l.nombre}${l.sku ? ` (${l.sku})` : ""}${l.color ? `, color: ${l.color.nombre}` : ""}${l.esMayor ? `, por mayor ${soles(l.precio)} c/u` : ""} = ${soles(l.n * l.precio)}`),
      `Total: ${soles(total)}`,
    ].join("\n");
    window.open(`https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
  };

  return (
    <Contexto.Provider value={{ productos, unidades, unidadesDe: (v) => sumarSku(cantidades, v), agregar, fijar, abrir }}>
      {children}
      <p className="sr-only" aria-live="polite">{aviso}</p>
      <dialog
        ref={dialogo}
        className="catalog-dialog"
        aria-labelledby="carrito-titulo"
        onClick={(e) => e.target === e.currentTarget && cerrar()}
      >
        <div className="p-6 sm:p-8">
          <div className="flex items-center justify-between">
            <h2 id="carrito-titulo" className="font-display text-3xl font-bold text-k-orange">
              Tu pedido
            </h2>
            <button type="button" onClick={cerrar} aria-label="Cerrar" className="grid h-10 w-10 place-items-center rounded-full bg-k-cream text-xl font-bold text-k-orange">
              ×
            </button>
          </div>

          {lineas.length === 0 ? (
            <p className="py-10 text-center text-k-ink/70">Todavía no agregaste productos.</p>
          ) : (
            <>
              <ul className="mt-4 divide-y divide-k-ink/10">
                {lineas.map((l) => (
                  <li key={l.id} className="flex gap-4 py-4">
                    {/* eslint-disable-next-line @next/next/no-img-element -- directo de Cloudinary, sin gastar el optimizador de Vercel */}
                    <img src={l.thumb} alt="" width={72} height={72} className="h-18 w-18 shrink-0 rounded-2xl bg-k-cream object-contain p-1" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold leading-snug">{l.nombre}</p>
                      {l.color && (
                        <p className="mt-1 flex items-center gap-1.5 text-sm text-k-ink/70">
                          {l.color.hex && (
                            <span className="muestra muestra-chica" style={{ background: l.color.hex }} aria-hidden="true" />
                          )}
                          Color: {l.color.nombre}
                        </p>
                      )}
                      {l.esMayor && (
                        <p className="mt-1 flex items-baseline gap-2 text-sm tabular-nums">
                          <s className="text-k-ink/60">{soles(l.normal)}</s>
                          <span className="font-bold text-k-green">{soles(l.precio)}</span>
                        </p>
                      )}
                      {l.faltan > 0 && l.mayor && (
                        <p className="mt-1 text-sm font-semibold text-k-green tabular-nums">
                          +{l.faltan} y pagas {soles(l.mayor)} c/u
                        </p>
                      )}
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1">
                          <button type="button" className="paso" onClick={() => fijar(l.id, l.n - 1)} aria-label={`Quitar una unidad de ${l.nombre}${l.color ? `, color ${l.color.nombre}` : ""}`}>−</button>
                          <span className="w-8 text-center font-bold tabular-nums">{l.n}</span>
                          <button type="button" className="paso" onClick={() => fijar(l.id, l.n + 1)} aria-label={`Agregar una unidad de ${l.nombre}${l.color ? `, color ${l.color.nombre}` : ""}`}>+</button>
                        </div>
                        <span className="font-bold tabular-nums">{soles(l.n * l.precio)}</span>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
              <div className="flex items-baseline justify-between border-t-2 border-k-ink/10 pt-4">
                <span className="font-semibold">Total</span>
                <span className="font-display text-3xl font-bold text-k-orange tabular-nums">{soles(total)}</span>
              </div>
              {ahorro > 0.004 && (
                <p className="mt-1 text-right text-sm font-semibold text-k-green">Ahorras {soles(ahorro)}</p>
              )}
              <button type="button" onClick={pedir} className="btn btn-orange mt-5 w-full justify-center text-lg">
                <SocialIcons.whatsapp className="h-6 w-6" />
                Pedir por WhatsApp
              </button>
              <p className="mt-4 text-center text-xs text-k-ink/60">
                Confirmamos disponibilidad, pago y entrega por WhatsApp.
              </p>
            </>
          )}
        </div>
      </dialog>
    </Contexto.Provider>
  );
}

export function BotonCarrito() {
  const { unidades, abrir } = useTienda();
  return (
    <button type="button" data-carrito onClick={abrir} className="btn btn-orange !px-5 !py-2.5" aria-label={`Ver tu pedido, ${unidades} productos`}>
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M6 8h12l1.2 12H4.8zM9 8V6a3 3 0 0 1 6 0v2" />
      </svg>
      <span className="tabular-nums">{unidades}</span>
    </button>
  );
}
