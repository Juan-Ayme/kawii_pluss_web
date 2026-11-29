"use client";

import { useRef, useState } from "react";
import { Comprador } from "./Comprador";
import type { Producto } from "./tipos";

export function Detalle({ p }: { p: Producto }) {
  const [iv, setIv] = useState(0);
  const [foto, setFoto] = useState(0);
  const grande = useRef<HTMLImageElement>(null);
  const v = p.variantes[iv];
  const fotos = v.fotos.length ? v.fotos : [p.foto];
  const actual = fotos[foto] ?? fotos[0];

  return (
    <div className="mt-6 grid gap-8 md:grid-cols-2 md:gap-12">
      <div>
        <div className="producto-foto">
          {/* eslint-disable-next-line @next/next/no-img-element -- directo de Cloudinary, sin gastar el optimizador de Vercel */}
          <img ref={grande} src={actual.url} alt={p.nombre} width={1000} height={1000} fetchPriority="high" />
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
        <Comprador
          p={p}
          iv={iv}
          onVariante={(i) => {
            setIv(i);
            setFoto(0);
          }}
          foto={() => grande.current}
        />
      </div>
    </div>
  );
}
