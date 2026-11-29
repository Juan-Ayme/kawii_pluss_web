"use client";

import { useState } from "react";
import { useTienda } from "./Carrito";
import { nombreVariante, soles, type Producto } from "./tipos";

export function Detalle({ p }: { p: Producto }) {
  const { agregar } = useTienda();
  const [iv, setIv] = useState(0);
  const [foto, setFoto] = useState(0);
  const v = p.variantes[iv];
  const fotos = v.fotos.length ? v.fotos : [p.foto];
  const actual = fotos[foto] ?? fotos[0];

  return (
    <div className="mt-6 grid gap-8 md:grid-cols-2 md:gap-12">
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
        <p className="font-display mt-4 text-4xl font-bold text-k-orange tabular-nums">{soles(v.precio)}</p>
        <p className="mt-1 text-sm text-k-ink/60">Incluye IGV{v.sku ? ` · Código ${v.sku}` : ""}</p>

        {p.variantes.length > 1 ? (
          <div className="mt-6" role="group" aria-label="Opciones">
            <p className="text-sm font-semibold">Elige una opción</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {p.variantes.map((x, i) => (
                <button key={x.id} type="button" className="chip" aria-pressed={i === iv} onClick={() => { setIv(i); setFoto(0); }}>
                  {nombreVariante(x, i)}
                </button>
              ))}
            </div>
          </div>
        ) : (
          v.nombre && <p className="mt-4">{v.nombre}</p>
        )}

        {v.colores.length > 0 && (
          <div className="mt-6">
            <p className="text-sm font-semibold">Colores</p>
            <div className="mt-2 flex gap-2" aria-hidden="true">
              {v.colores.map((c) => (
                <span key={c} className="h-8 w-8 rounded-full border-2 border-white shadow" style={{ background: c }} />
              ))}
            </div>
          </div>
        )}

        <button type="button" onClick={() => agregar(v.id)} className="btn btn-orange btn-shine mt-8 w-full justify-center text-lg sm:w-auto">
          Agregar al pedido
        </button>
      </div>
    </div>
  );
}
