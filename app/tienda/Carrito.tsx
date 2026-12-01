"use client";

import Link from "next/link";
import { createContext, useContext, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { SITE } from "../site";
import { SocialIcons } from "../components/Icons";
import { CampoCantidad } from "./CampoCantidad";
import { claveDe, CUALQUIERA, eligeColor, nombresColores } from "./colores";
import { CamposEntrega, ENTREGA_VACIA, guardarEntrega, leerEntrega, lineasEntrega, type Entrega } from "./Entrega";
import { Falta } from "./Falta";
import { crearPedido, type LineaPedido } from "./pedido";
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

// Con DNI el cliente suma y ve sus puntos; quien no quiere darlo pone su nombre (uno de los dos).
// Se recuerdan en este navegador el celular, el nombre y esa elección. El DNI no se guarda.
type Cliente = { nombre: string; telefono: string; dni: string; sinDni: boolean; acepta: boolean };
const CLAVE_CLIENTE = "kawii-cliente";
const CLIENTE_VACIO: Cliente = { nombre: "", telefono: "", dni: "", sinDni: false, acepta: false };

type Campo = "nombre" | "dni" | "telefono" | "acepta" | "entrega" | "direccion";
const AVISOS: Record<Campo, string> = {
  nombre: "Escribe tu nombre para saber a quién atendemos.",
  dni: "Escribe los 8 números de tu DNI.",
  telefono: "Escribe tu celular de 9 dígitos, por ejemplo 987 654 321.",
  acepta: "Para enviar tu pedido, marca esta casilla.",
  entrega: "Elige cómo quieres recibir tu pedido.",
  direccion: "Usa tu ubicación o escribe tu dirección.",
};

function Papelera() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" />
    </svg>
  );
}

function leerCliente(): Cliente {
  try {
    const g: unknown = JSON.parse(localStorage.getItem(CLAVE_CLIENTE) ?? "{}");
    if (g && typeof g === "object") {
      const { nombre, telefono, sinDni } = g as Record<string, unknown>;
      return {
        ...CLIENTE_VACIO,
        nombre: typeof nombre === "string" ? nombre.slice(0, 80) : "",
        telefono: typeof telefono === "string" ? telefono.slice(0, 16) : "",
        sinDni: sinDni === true,
      };
    }
  } catch {}
  return CLIENTE_VACIO;
}

function guardarCliente(c: Cliente) {
  try {
    localStorage.setItem(CLAVE_CLIENTE, JSON.stringify({ nombre: c.nombre.trim(), telefono: c.telefono.trim(), sinDni: c.sinDni }));
  } catch {}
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
            return [{ id, vid: v.id, n, nombre, color, sku: v.sku, precio: unidad, normal: v.precio, mayor: mayor?.precio, esMayor, faltan, thumb: (v.fotos[0] ?? p.foto).thumb }];
          });
        }),
      ),
    [productos, cantidades],
  );
  const unidades = lineas.reduce((s, l) => s + l.n, 0);
  const total = lineas.reduce((s, l) => s + l.n * l.precio, 0);
  const ahorro = lineas.reduce((s, l) => s + l.n * (l.normal - l.precio), 0);

  const cerrar = () => dialogo.current?.close();
  const [aviso, setAviso] = useState("");
  const agregar = (id: string, nombre: string, cantidad = 1) => {
    const n = Math.min((leer()[id] ?? 0) + cantidad, MAX);
    fijar(id, n);
    setAviso(`${nombre} agregado a tu pedido. Cantidad: ${n}`); // para lectores de pantalla
  };

  const quitarProducto = (id: string, nombre: string) => {
    fijar(id, 0);
    setAviso(`${nombre} quitado de tu pedido`);
  };
  const [vaciando, setVaciando] = useState(false);
  const vaciar = () => {
    guardar({});
    setVaciando(false);
    setAviso("Tu pedido quedó vacío");
  };

  const [cliente, setCliente] = useState<Cliente>(CLIENTE_VACIO);
  // Los datos recordados se leen al abrir el carrito (no al renderizar: el servidor no tiene localStorage).
  const [entrega, setEntrega] = useState<Entrega>(ENTREGA_VACIA);
  const abrir = () => {
    setCliente((c) => (c.nombre || c.telefono || c.dni ? c : { ...leerCliente(), acepta: c.acepta }));
    setEntrega((e) => (e.modo ? e : leerEntrega()));
    dialogo.current?.showModal();
  };
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");
  // Avisos propios en vez del globo del navegador ("Marque esta casilla…").
  const [faltan, setFaltan] = useState<Partial<Record<Campo, string>>>({});
  const quitar = (c: Campo) => setFaltan((f) => (c in f ? { ...f, [c]: undefined } : f));
  const invalido = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); // sin globo del navegador
    const campo = e.target as HTMLInputElement;
    const nombre = campo.name as Campo;
    if (!(nombre in AVISOS)) return;
    setFaltan((f) => ({ ...f, [nombre]: AVISOS[nombre] }));
    if (e.currentTarget.querySelector(":invalid") === campo) {
      campo.focus({ preventScroll: true });
      (campo.closest("label") ?? campo).scrollIntoView({ block: "center", behavior: "smooth" });
    }
  };
  const ayuda = (c: Campo) =>
    faltan[c] ? { "aria-invalid": true, "aria-describedby": `falta-${c}` } : {};

  const mensaje = (numero: string | null, ls: { n: number; nombre: string; sku: string | null; color: string | null; precio: number }[], tot: number) =>
    [
      `¡Hola ${SITE.name}! Quiero hacer este pedido${numero ? ` (${numero})` : ""}:`,
      ...ls.map((l) => `• ${l.n} x ${l.nombre}${l.sku ? ` (${l.sku})` : ""}${l.color ? `, color: ${l.color}` : ""} = ${soles(l.n * l.precio)}`),
      `Total: ${soles(tot)}`,
      ...(cliente.sinDni ? [`A nombre de: ${cliente.nombre.trim()}`] : []),
      // Sin número de pedido (el sistema no respondió) el equipo necesita el DNI para ubicar al cliente.
      ...(!numero && !cliente.sinDni ? [`DNI: ${cliente.dni}`] : []),
      ...lineasEntrega(entrega),
    ].join("\n");

  const pedir = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (enviando) return;
    setError("");
    setEnviando(true);
    guardarCliente(cliente);
    guardarEntrega(entrega);
    // La ventana se abre YA (en el clic): si se abre después de esperar al servidor, el navegador la bloquea.
    const ventana = window.open("", "_blank");
    if (ventana) ventana.opener = null;
    const ir = (texto: string) => {
      const url = `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(texto)}`;
      if (ventana) ventana.location.href = url;
      else window.location.href = url;
    };
    const locales = lineas.map((l) => ({ ...l, color: l.color?.nombre ?? null }));
    try {
      const r = await crearPedido({
        nombre: cliente.sinDni ? cliente.nombre : "",
        dni: cliente.sinDni ? "" : cliente.dni,
        telefono: cliente.telefono,
        acepta: cliente.acepta,
        items: lineas.map((l) => ({ variante_id: l.vid, n: l.n, color: l.color?.nombre ?? null })),
      });
      if (r.ok) ir(mensaje(r.numero, r.lineas as LineaPedido[], r.total));
      else if (r.reintentar) ir(mensaje(null, locales, total)); // sin sistema igual se vende: va sin número
      else {
        ventana?.close();
        setError(r.error);
      }
    } catch {
      ir(mensaje(null, locales, total));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Contexto.Provider value={{ productos, unidades, unidadesDe: (v) => sumarSku(cantidades, v), agregar, fijar, abrir }}>
      {children}
      <p className="sr-only" aria-live="polite">{aviso}</p>
      <dialog
        ref={dialogo}
        className="catalog-dialog carrito"
        aria-labelledby="carrito-titulo"
        onClick={(e) => e.target === e.currentTarget && cerrar()}
      >
        <div className="p-5 sm:p-8">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 id="carrito-titulo" className="font-display text-3xl font-bold text-k-orange">
                Tu pedido
              </h2>
              {lineas.length > 0 && (
                <p className="mt-1 text-sm text-k-ink/60">
                  {lineas.length} {lineas.length === 1 ? "producto" : "productos"} · {unidades}{" "}
                  {unidades === 1 ? "unidad" : "unidades"}
                </p>
              )}
            </div>
            <button type="button" onClick={cerrar} aria-label="Cerrar" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-k-cream text-xl font-bold text-k-orange">
              ×
            </button>
          </div>

          {lineas.length === 0 ? (
            <p className="py-10 text-center text-k-ink/70">Todavía no agregaste productos.</p>
          ) : (
            <div className="carrito-cuerpo">
             <section aria-label="Productos">
              <ul className="mt-2 divide-y divide-k-ink/10">
                {lineas.map((l) => (
                  <li key={l.id} className="relative flex gap-3 py-5 sm:gap-4">
                    {/* eslint-disable-next-line @next/next/no-img-element -- directo de Cloudinary, sin gastar el optimizador de Vercel */}
                    <img src={l.thumb} alt="" width={96} height={96} className="h-16 w-16 shrink-0 rounded-2xl bg-k-cream object-contain p-1.5 sm:h-24 sm:w-24" />
                    <button type="button" className="quitar absolute right-0 top-4" onClick={() => quitarProducto(l.id, l.nombre)}
                      aria-label={`Quitar ${l.nombre}${l.color ? `, color ${l.color.nombre}` : ""} del pedido`} title="Quitar del pedido">
                      <Papelera />
                    </button>
                    <div className="min-w-0 flex-1 pr-11">
                      <p className="font-semibold leading-snug sm:text-[1.05rem]">{l.nombre}</p>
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
                      <div className="mt-3 flex items-center justify-between gap-2">
                        <div className="contador" role="group" aria-label={`Cantidad de ${l.nombre}`}>
                          {/* En 1 no baja: para sacar el producto está la papelera (una sola forma de quitar). */}
                          <button type="button" disabled={l.n <= 1} onClick={() => fijar(l.id, l.n - 1)}
                            aria-label={`Una unidad menos de ${l.nombre}`}>−</button>
                          <CampoCantidad valor={l.n} onCambio={(m) => fijar(l.id, m)} etiqueta={`Cantidad de ${l.nombre}`} />
                          <button type="button" onClick={() => fijar(l.id, l.n + 1)} aria-label={`Una unidad más de ${l.nombre}`}>+</button>
                        </div>
                        <span className="whitespace-nowrap font-bold tabular-nums sm:text-lg">{soles(l.n * l.precio)}</span>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
              <div className="flex min-h-11 items-center justify-between gap-3 border-t border-k-ink/10 py-2">
                {vaciando ? (
                  <>
                    <span className="text-sm font-semibold">¿Quitar todos los productos?</span>
                    <span className="flex gap-2">
                      <button type="button" className="rounded-full bg-k-cream px-4 py-1.5 text-sm font-semibold" onClick={() => setVaciando(false)}>No</button>
                      <button type="button" className="rounded-full bg-red-600 px-4 py-1.5 text-sm font-semibold text-white" onClick={vaciar}>Sí, vaciar</button>
                    </span>
                  </>
                ) : (
                  <button type="button" className="vaciar" onClick={() => setVaciando(true)}>
                    <Papelera /> Vaciar pedido
                  </button>
                )}
              </div>
             </section>
             <aside className="carrito-resumen" aria-label="Total y tus datos">
              <div className="flex items-baseline justify-between">
                <span className="text-lg font-semibold">Total</span>
                <span className="font-display text-4xl font-bold text-k-orange tabular-nums">{soles(total)}</span>
              </div>
              {ahorro > 0.004 && (
                <p className="mt-1 text-right text-sm font-semibold text-k-green">Ahorras {soles(ahorro)}</p>
              )}
              <form onSubmit={pedir} onInvalidCapture={invalido} className="mt-5 space-y-4 rounded-3xl bg-k-cream/60 p-5">
                <h3 className="font-display text-xl font-bold">Tus datos</h3>
                {cliente.sinDni ? (
                  <label className="block text-sm font-semibold">
                    Nombre
                    <input name="nombre" required minLength={2} maxLength={80} autoComplete="given-name" className="campo" value={cliente.nombre}
                      {...ayuda("nombre")}
                      onChange={(e) => { setCliente({ ...cliente, nombre: e.target.value }); quitar("nombre"); }} />
                    <Falta campo="nombre" texto={faltan.nombre} />
                  </label>
                ) : (
                  <label className="block text-sm font-semibold">
                    DNI <span className="font-normal text-k-ink/60">· con tu DNI sumas y ves tus puntos</span>
                    <input name="dni" required inputMode="numeric" pattern="\d{8}" minLength={8} maxLength={8} autoComplete="off" className="campo"
                      {...ayuda("dni")}
                      value={cliente.dni} onChange={(e) => { setCliente({ ...cliente, dni: e.target.value.replace(/\D/g, "") }); quitar("dni"); }} />
                    <Falta campo="dni" texto={faltan.dni} />
                  </label>
                )}
                <button type="button" className="text-sm font-semibold text-k-orange underline"
                  onClick={() => { setCliente({ ...cliente, sinDni: !cliente.sinDni }); quitar("dni"); quitar("nombre"); }}>
                  {cliente.sinDni ? "Prefiero poner mi DNI" : "No tengo DNI o prefiero no darlo"}
                </button>
                <label className="block text-sm font-semibold">
                  Celular (WhatsApp)
                  <input name="telefono" required inputMode="tel" autoComplete="tel-national" pattern="\+?[0-9 ]{9,15}" maxLength={16}
                    placeholder="9xx xxx xxx" className="campo" value={cliente.telefono} {...ayuda("telefono")}
                    onChange={(e) => { setCliente({ ...cliente, telefono: e.target.value }); quitar("telefono"); }} />
                  <Falta campo="telefono" texto={faltan.telefono} />
                </label>
                <CamposEntrega valor={entrega} onCambio={setEntrega}
                  avisos={{ entrega: faltan.entrega, direccion: faltan.direccion }} limpiar={quitar} />
                <div>
                  <label className={`flex items-start gap-2 rounded-2xl text-sm transition-colors ${faltan.acepta ? "-m-2 bg-red-50 p-2 ring-2 ring-red-300" : ""}`}>
                    <input name="acepta" type="checkbox" required className="mt-1 h-4 w-4 shrink-0 accent-k-orange" checked={cliente.acepta}
                      {...ayuda("acepta")}
                      onChange={(e) => { setCliente({ ...cliente, acepta: e.target.checked }); quitar("acepta"); }} />
                    <span>
                      Acepto que Kawii Pluss use estos datos para atender mi pedido, según la{" "}
                      <Link href="/privacidad" target="_blank" className="font-semibold text-k-orange underline">política de privacidad</Link>.
                    </span>
                  </label>
                  <Falta campo="acepta" texto={faltan.acepta} />
                </div>
                {error && <p role="alert" className="text-sm font-semibold text-red-700">{error}</p>}
                <button type="submit" disabled={enviando} className="btn btn-orange w-full justify-center text-lg disabled:opacity-60">
                  <SocialIcons.whatsapp className="h-6 w-6" />
                  {enviando ? "Registrando…" : "Pedir por WhatsApp"}
                </button>
              </form>
              <p className="mt-4 text-center text-xs text-k-ink/60">
                Confirmamos disponibilidad, pago y entrega por WhatsApp.
              </p>
             </aside>
            </div>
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
