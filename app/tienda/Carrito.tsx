"use client";

import { createContext, useContext, useMemo, useRef, useSyncExternalStore } from "react";
import { SITE } from "../site";
import { SocialIcons } from "../components/Icons";
import { nombreVariante, soles, type Producto } from "./tipos";

// En el navegador solo se guarda {idVariante: cantidad}. Nombre, precio y foto salen siempre del
// catálogo vigente, así un carrito viejo nunca muestra un precio desactualizado.
type Cantidades = Record<string, number>;
const CLAVE = "kawii-carrito";
const MAX = 99;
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

function fijar(id: number, n: number) {
  const c = { ...leer() };
  if (n > 0) c[id] = Math.min(n, MAX);
  else delete c[id];
  guardar(c);
}

type Ctx = { productos: Producto[]; unidades: number; agregar: (id: number) => void; abrir: () => void };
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
          const n = cantidades[v.id];
          if (!n) return [];
          const nombre = p.variantes.length > 1 || v.nombre ? `${p.nombre} - ${nombreVariante(v, i)}` : p.nombre;
          return [{ id: v.id, n, nombre, sku: v.sku, precio: v.precio, thumb: (v.fotos[0] ?? p.foto).thumb }];
        }),
      ),
    [productos, cantidades],
  );
  const unidades = lineas.reduce((s, l) => s + l.n, 0);
  const total = lineas.reduce((s, l) => s + l.n * l.precio, 0);

  const abrir = () => dialogo.current?.showModal();
  const cerrar = () => dialogo.current?.close();
  const agregar = (id: number) => {
    fijar(id, (leer()[id] ?? 0) + 1);
    abrir();
  };

  const pedir = () => {
    const msg = [
      `¡Hola ${SITE.name}! 👋 Quiero hacer este pedido:`,
      ...lineas.map((l) => `• ${l.n} x ${l.nombre}${l.sku ? ` (${l.sku})` : ""} = ${soles(l.n * l.precio)}`),
      `Total: ${soles(total)}`,
    ].join("\n");
    window.open(`https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
  };

  return (
    <Contexto.Provider value={{ productos, unidades, agregar, abrir }}>
      {children}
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
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1">
                          <button type="button" className="paso" onClick={() => fijar(l.id, l.n - 1)} aria-label={`Quitar una unidad de ${l.nombre}`}>−</button>
                          <span className="w-8 text-center font-bold tabular-nums">{l.n}</span>
                          <button type="button" className="paso" onClick={() => fijar(l.id, l.n + 1)} aria-label={`Agregar una unidad de ${l.nombre}`}>+</button>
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
    <button type="button" onClick={abrir} className="btn btn-orange !px-5 !py-2.5" aria-label={`Ver tu pedido, ${unidades} productos`}>
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M6 8h12l1.2 12H4.8zM9 8V6a3 3 0 0 1 6 0v2" />
      </svg>
      <span className="tabular-nums">{unidades}</span>
    </button>
  );
}
