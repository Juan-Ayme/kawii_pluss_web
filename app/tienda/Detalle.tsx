"use client";

import { useState } from "react";
import { BotonAgregar } from "./BotonAgregar";
import { claveDe, CUALQUIERA, eligeColor, nombresColores } from "./colores";
import { SelectorColor } from "./SelectorColor";
import { Precio } from "./Precio";
import { useTienda } from "./Carrito";
import { MAX_UNIDADES, nombreVariante, precioUnidad, soles, type Producto } from "./tipos";

export function Detalle({ p }: { p: Producto }) {
  const [iv, setIv] = useState(0);
  const [foto, setFoto] = useState(0);
  const [color, setColor] = useState<string | null>(null);
  const [falta, setFalta] = useState(false);
  const [cantidad, setCantidad] = useState(1);
  const { unidadesDe } = useTienda();
  const v = p.variantes[iv];
  const fotos = v.fotos.length ? v.fotos : [p.foto];
  const actual = fotos[foto] ?? fotos[0];

  return (
    <div className="detalle mt-6 grid gap-8 md:grid-cols-2 md:gap-12">
      <div>
        <div className="producto-foto">
          {/* eslint-disable-next-line @next/next/no-img-element -- directo de Cloudinary, sin gastar el optimizador de Vercel */}
          <img src={actual.url} alt={p.nombre} width={1000} height={1000} fetchPriority="high" />
        </div>
        {fotos.length > 1 && (
          <div className="mt-3 flex gap-3">
            {fotos.map((f, i) => (
              <button key={f.url} type="button" className="miniatura" aria-pressed={i === foto} aria-label={`Foto ${i + 1}`} onClick={() => setFoto(i)}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={f.thumb} alt="" width={80} height={80} />
              </button>
            ))}
          </div>
        )}
      </div>

      <div>
        <p className="font-semibold text-k-green">{p.categoria}</p>
        <h1 className="font-display mt-2 text-3xl font-bold leading-tight md:text-5xl">{p.nombre}</h1>
        <Precio variantes={[v]} grande porAgregar={cantidad} onElegir={setCantidad} />
        <p className="mt-1 text-sm text-k-ink/60">{v.sku && `${v.sku} · `}IGV incluido</p>

        {p.variantes.length > 1 ? (
          <div className="mt-6" role="group" aria-label="Opciones">
            <p className="text-sm font-semibold">Opción</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {p.variantes.map((x, i) => (
                <button key={x.id} type="button" className="chip" aria-pressed={i === iv} onClick={() => { setIv(i); setFoto(0); setColor(null); setFalta(false); setCantidad(1); }}>
                  {nombreVariante(x, i)}
                </button>
              ))}
            </div>
          </div>
        ) : (
          v.nombre && <p className="mt-4">{v.nombre}</p>
        )}

        <SelectorColor key={v.id} v={v} color={color} falta={falta} onElegir={(c) => { setColor(c); setFalta(false); }} />

        <div className="mt-8 flex flex-wrap items-center gap-3 sm:gap-4">
          <div className="cantidad" role="group" aria-label="Cantidad">
            <button type="button" onClick={() => setCantidad((n) => Math.max(1, n - 1))} disabled={cantidad === 1} aria-label="Una unidad menos">−</button>
            <output aria-live="polite">{cantidad}</output>
            <button type="button" onClick={() => setCantidad((n) => Math.min(MAX_UNIDADES, n + 1))} disabled={cantidad === MAX_UNIDADES} aria-label="Una unidad más">+</button>
          </div>
          <BotonAgregar
            clave={claveDe(v.id, color)}
            cantidad={cantidad}
            despues={() => setCantidad(1)}
            etiqueta={`Agregar ${cantidad}`}
            producto={color && color !== CUALQUIERA ? `${p.nombre}, color ${nombresColores(v.colores).get(color)}` : p.nombre}
            contenedor=".detalle"
            className="btn btn-orange btn-shine flex-1 justify-center whitespace-nowrap !px-4 tabular-nums sm:min-w-64 sm:flex-none sm:text-lg"
            antes={() => {
              const ok = !eligeColor(v) || color !== null;
              setFalta(!ok);
              return ok;
            }}
          >
            Agregar {soles(cantidad * precioUnidad(v, unidadesDe(v) + cantidad))}
          </BotonAgregar>
        </div>
      </div>
    </div>
  );
}
