"use client";

import Link from "next/link";
import { createContext, useContext, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { SITE } from "../site";
import { SocialIcons } from "../components/Icons";
import { CampoCantidad } from "./CampoCantidad";
import { CamposEntrega, ENTREGA_VACIA, guardarEntrega, leerEntrega, lineasEntrega, type Entrega } from "./Entrega";
import { Falta } from "./Falta";
import { crearPedido, type LineaPedido } from "./pedido";
import { MAX_UNIDADES as MAX, mayorDe, nombreVariante, precioUnidad, soles, type Producto, type Variante } from "./tipos";

// En el navegador solo se guarda {id del SKU: cantidad}. Nombre, precio y foto salen siempre del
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
      for (const [clave, n] of Object.entries(guardado)) {
        // Carritos de cuando se elegía color ("5478:#ffff00"): se suman al SKU.
        const id = clave.split(":")[0];
        if (Number.isInteger(n) && n > 0) limpio[id] = Math.min((limpio[id] ?? 0) + n, MAX);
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

type Campo = "nombre" | "dni" | "telefono" | "acepta" | "entrega" | "departamento" | "provincia" | "distrito";
const AVISOS: Record<Campo, string> = {
  nombre: "Escribe tu nombre para saber a quién atendemos.",
  dni: "Escribe los 8 números de tu DNI.",
  telefono: "Escribe tu celular de 9 dígitos, por ejemplo 987 654 321.",
  acepta: "Para enviar tu pedido, marca esta casilla.",
  entrega: "Elige cómo quieres recibir tu pedido.",
  departamento: "Elige el departamento.",
  provincia: "Elige la provincia.",
  distrito: "Elige el distrito.",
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

/** «Te puede gustar»: 3 productos que no están en el pedido, de un solo SKU (se agregan con un toque).
 *  Primero los de la misma categoría que lo que lleva, luego del mismo departamento; dentro de cada grupo,
 *  los más baratos (complementos que se suman sin pensarlo). Sin azar: la lista no salta al agregar. */
function recomendar(productos: Producto[], c: Cantidades, cuantos = 3) {
  const enPedido = productos.filter((p) => p.variantes.some((v) => c[String(v.id)]));
  if (!enPedido.length) return [];
  const categorias = new Set(enPedido.map((p) => `${p.departamento}|${p.categoria}`));
  const departamentos = new Set(enPedido.map((p) => p.departamento));
  const puntos = (p: Producto) =>
    categorias.has(`${p.departamento}|${p.categoria}`) ? 2 : departamentos.has(p.departamento) ? 1 : 0;
  return productos
    .filter((p) => p.variantes.length === 1 && !p.variantes.some((v) => c[String(v.id)]))
    .map((p) => ({ p, v: p.variantes[0], puntos: puntos(p) }))
    .sort((a, b) => b.puntos - a.puntos || a.v.precio - b.v.precio || a.p.id - b.p.id)
    .slice(0, cuantos);
}

/** Unidades del SKU en el carrito: con ellas se decide el precio por mayor. */
const sumarSku = (c: Cantidades, v: Variante) => c[String(v.id)] ?? 0;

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
          const id = String(v.id);
          const n = cantidades[id];
          if (!n) return [];
          const unidad = precioUnidad(v, n);
          const mayor = mayorDe(v);
          const esMayor = unidad < v.precio;
          const faltan = mayor && !esMayor ? mayor.desde - n : 0;
          return [{ id, vid: v.id, n, nombre, sku: v.sku, precio: unidad, normal: v.precio, mayor: mayor?.precio, esMayor, faltan, thumb: (v.fotos[0] ?? p.foto).thumb }];
        }),
      ),
    [productos, cantidades],
  );
  const unidades = lineas.reduce((s, l) => s + l.n, 0);
  const total = lineas.reduce((s, l) => s + l.n * l.precio, 0);
  const ahorro = lineas.reduce((s, l) => s + l.n * (l.normal - l.precio), 0);
  // El producto más cerca del precio mayorista (hasta 5 unidades): se ofrece arriba con un botón.
  const cercaMayor = lineas
    .filter((l) => l.faltan > 0 && l.faltan <= 5 && l.mayor)
    .sort((a, b) => a.faltan - b.faltan)[0];
  const recomendados = useMemo(() => recomendar(productos, cantidades), [productos, cantidades]);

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
  // Dos fases para no cargar la pantalla: 1) revisar el pedido, 2) datos y envío por WhatsApp.
  const [paso, setPaso] = useState<1 | 2>(1);
  const irAPaso = (n: 1 | 2) => {
    setPaso(n);
    // Arriba de todo y el foco en el título (no en un campo: en celular abriría el teclado de golpe).
    requestAnimationFrame(() => {
      dialogo.current?.scrollTo({ top: 0 });
      dialogo.current?.querySelector<HTMLElement>("#carrito-titulo")?.focus({ preventScroll: true });
    });
  };
  // Los datos recordados se leen al abrir el carrito (no al renderizar: el servidor no tiene localStorage).
  const [entrega, setEntrega] = useState<Entrega>(ENTREGA_VACIA);
  const abrir = () => {
    setCliente((c) => (c.nombre || c.telefono || c.dni ? c : { ...leerCliente(), acepta: c.acepta }));
    setEntrega((e) => (e.modo ? e : leerEntrega()));
    setPaso(1);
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
    const locales = lineas.map((l) => ({ ...l, color: null }));
    try {
      const r = await crearPedido({
        nombre: cliente.sinDni ? cliente.nombre : "",
        dni: cliente.sinDni ? "" : cliente.dni,
        telefono: cliente.telefono,
        acepta: cliente.acepta,
        items: lineas.map((l) => ({ variante_id: l.vid, n: l.n, color: null })),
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
              <h2 id="carrito-titulo" tabIndex={-1} className="font-display text-3xl font-bold text-k-orange outline-none">
                {paso === 1 || lineas.length === 0 ? "Tu pedido" : "Tus datos"}
              </h2>
              {lineas.length > 0 && paso === 1 && (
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
          {lineas.length > 0 && (
            <ol className="fases" aria-label="Pasos para hacer tu pedido">
              <li className="hecha" aria-current={paso === 1 ? "step" : undefined}><span>1</span>Pedido</li>
              <li className={paso === 2 ? "hecha" : ""} aria-current={paso === 2 ? "step" : undefined}><span>2</span>Datos</li>
              <li><span>3</span>WhatsApp</li>
            </ol>
          )}

          {lineas.length === 0 ? (
            <p className="py-10 text-center text-k-ink/70">Todavía no agregaste productos.</p>
          ) : paso === 1 ? (
            <div className="carrito-cuerpo">
             <section aria-label="Productos">
              <ul className="mt-2 divide-y divide-k-ink/10">
                {lineas.map((l) => (
                  <li key={l.id} className="relative flex gap-3 py-5 sm:gap-4">
                    {/* eslint-disable-next-line @next/next/no-img-element -- directo de Cloudinary, sin gastar el optimizador de Vercel */}
                    <img src={l.thumb} alt="" width={96} height={96} className="h-16 w-16 shrink-0 rounded-2xl bg-k-cream object-contain p-1.5 sm:h-24 sm:w-24" />
                    <button type="button" className="quitar absolute right-0 top-4" onClick={() => quitarProducto(l.id, l.nombre)}
                      aria-label={`Quitar ${l.nombre} del pedido`} title="Quitar del pedido">
                      <Papelera />
                    </button>
                    <div className="min-w-0 flex-1 pr-11">
                      <p className="font-semibold leading-snug sm:text-[1.05rem]">{l.nombre}</p>
                      {l.esMayor && (
                        <p className="mt-1 flex items-baseline gap-2 text-sm tabular-nums">
                          <s className="text-k-ink/60">{soles(l.normal)}</s>
                          <span className="font-bold text-k-green">{soles(l.precio)}</span>
                        </p>
                      )}
                      {l.faltan > 0 && l.mayor && l.id !== cercaMayor?.id && (
                        <p className="mt-1 text-sm font-semibold text-k-green tabular-nums">
                          Agrega {l.faltan} más y pagas {soles(l.mayor)} cada uno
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
             <aside className="carrito-resumen" aria-label="Total">
              <div className="flex items-baseline justify-between">
                <span className="text-lg font-semibold">Total</span>
                <span className="font-display text-4xl font-bold text-k-orange tabular-nums">{soles(total)}</span>
              </div>
              {ahorro > 0.004 && (
                <p className="mt-1 text-right text-sm font-semibold text-k-green">Ahorras {soles(ahorro)}</p>
              )}
              {cercaMayor?.mayor && (
                <div className="mt-4 flex items-center gap-3 rounded-2xl bg-k-green/10 p-3 text-sm text-k-green">
                  <p className="min-w-0 flex-1">
                    <span className="font-bold">
                      {cercaMayor.faltan === 1 ? "Te falta 1" : `Te faltan ${cercaMayor.faltan}`} para el precio mayorista
                    </span>{" "}
                    en {cercaMayor.nombre}: {soles(cercaMayor.mayor)} c/u y ahorras{" "}
                    {soles((cercaMayor.n + cercaMayor.faltan) * (cercaMayor.normal - cercaMayor.mayor))}.
                  </p>
                  <button type="button" className="shrink-0 rounded-full bg-k-green px-3 py-1.5 font-bold text-white"
                    onClick={() => agregar(cercaMayor.id, cercaMayor.nombre, cercaMayor.faltan)}>
                    +{cercaMayor.faltan}
                  </button>
                </div>
              )}
              <button type="button" onClick={() => irAPaso(2)} className="btn btn-orange mt-5 w-full justify-center text-lg">
                Continuar
              </button>
              <NoPagas />
              {recomendados.length > 0 && (
                <section aria-labelledby="recomendados-titulo" className="mt-6 border-t border-k-ink/10 pt-4">
                  <h3 id="recomendados-titulo" className="font-display text-lg font-bold">Te puede gustar</h3>
                  <ul className="mt-2 space-y-2">
                    {recomendados.map(({ p, v }) => (
                      <li key={p.id} className="recomendado">
                        {/* eslint-disable-next-line @next/next/no-img-element -- directo de Cloudinary */}
                        <img src={(v.fotos[0] ?? p.foto).thumb} alt="" width={56} height={56} loading="lazy" />
                        <div className="min-w-0 flex-1">
                          <p className="line-clamp-2 text-sm font-semibold leading-snug">{p.nombre}</p>
                          <p className="text-sm font-bold tabular-nums text-k-orange">{soles(v.precio)}</p>
                        </div>
                        <button type="button" onClick={() => agregar(String(v.id), p.nombre)} aria-label={`Agregar ${p.nombre}`}>
                          + Agregar
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
             </aside>
            </div>
          ) : (
            <div className="mx-auto mt-2 max-w-lg">
              <div className="flex items-center justify-between gap-3 rounded-2xl border-2 border-k-ink/10 px-4 py-3">
                <p className="text-sm">
                  {unidades} {unidades === 1 ? "unidad" : "unidades"} ·{" "}
                  <strong className="font-display text-xl text-k-orange tabular-nums">{soles(total)}</strong>
                </p>
                <button type="button" onClick={() => irAPaso(1)} className="text-sm font-semibold text-k-orange underline underline-offset-2">
                  Editar
                </button>
              </div>
                <form onSubmit={pedir} onInvalidCapture={invalido} className="mt-4 space-y-4 rounded-3xl bg-k-cream/60 p-4 sm:p-5">
                  <label className="block text-sm font-semibold">
                    Celular (WhatsApp)
                    <input name="telefono" required inputMode="tel" autoComplete="tel-national" pattern="\+?[0-9 ]{9,15}" maxLength={16}
                      placeholder="987 654 321" className="campo" value={cliente.telefono} {...ayuda("telefono")}
                      onChange={(e) => { setCliente({ ...cliente, telefono: e.target.value }); quitar("telefono"); }} />
                    <Falta campo="telefono" texto={faltan.telefono} />
                  </label>
                  <div>
                    {cliente.sinDni ? (
                      <label className="block text-sm font-semibold">
                        Tu nombre
                        <input name="nombre" required minLength={2} maxLength={80} autoComplete="given-name" className="campo" value={cliente.nombre}
                          {...ayuda("nombre")}
                          onChange={(e) => { setCliente({ ...cliente, nombre: e.target.value }); quitar("nombre"); }} />
                        <Falta campo="nombre" texto={faltan.nombre} />
                      </label>
                    ) : (
                      <label className="block text-sm font-semibold">
                        DNI <span className="font-normal text-k-ink/60">· para sumar tus puntos</span>
                        <input name="dni" required inputMode="numeric" pattern="\d{8}" minLength={8} maxLength={8} autoComplete="off" className="campo"
                          placeholder="8 números" {...ayuda("dni")}
                          value={cliente.dni} onChange={(e) => { setCliente({ ...cliente, dni: e.target.value.replace(/\D/g, "") }); quitar("dni"); }} />
                        <Falta campo="dni" texto={faltan.dni} />
                      </label>
                    )}
                    {/* Uno de los dos es obligatorio (el sistema necesita saber a quién atiende). */}
                    <button type="button" className="mt-1.5 text-xs text-k-ink/60 underline underline-offset-2 hover:text-k-ink"
                      onClick={() => { setCliente({ ...cliente, sinDni: !cliente.sinDni }); quitar("dni"); quitar("nombre"); }}>
                      {cliente.sinDni ? "Prefiero poner mi DNI" : "¿Prefieres no dar tu DNI? Pon tu nombre"}
                    </button>
                  </div>
                  <CamposEntrega valor={entrega} onCambio={setEntrega}
                    avisos={{ entrega: faltan.entrega, departamento: faltan.departamento, provincia: faltan.provincia, distrito: faltan.distrito }} limpiar={quitar} />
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
                  <button type="submit" disabled={enviando} className="btn btn-orange w-full justify-center whitespace-nowrap !px-4 text-lg disabled:opacity-60">
                    <SocialIcons.whatsapp className="h-6 w-6" />
                    {enviando ? "Enviando…" : "Pedir por WhatsApp"}
                  </button>
                  <NoPagas />
                </form>
              <button type="button" onClick={() => irAPaso(1)} className="mt-4 w-full text-center text-sm text-k-ink/60 underline underline-offset-2">
                ← Volver a tu pedido
              </button>
            </div>
          )}
        </div>
      </dialog>
    </Contexto.Provider>
  );
}

function NoPagas() {
  return (
    <p className="mt-3 flex items-center justify-center gap-1.5 text-sm font-semibold text-k-green">
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="5" y="11" width="14" height="9" rx="2" />
        <path d="M8 11V8a4 4 0 0 1 8 0v3" />
      </svg>
      No pagas nada ahora
    </p>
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
