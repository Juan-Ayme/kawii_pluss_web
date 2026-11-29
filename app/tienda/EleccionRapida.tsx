"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Comprador } from "./Comprador";
import type { Producto } from "./tipos";

type Props = { p: Producto; foto: () => HTMLImageElement | null | undefined; onCerrar: () => void };

/** Elegir color u opción sin salir de la lista. En celular sube desde abajo. */
export function EleccionRapida({ p, foto, onCerrar }: Props) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const [iv, setIv] = useState(0);
  const v = p.variantes[iv];
  const cerrar = () => dialogo.current?.close();

  useEffect(() => {
    const d = dialogo.current;
    if (d && !d.open) d.showModal();
  }, []);

  return (
    <dialog
      ref={dialogo}
      className="catalog-dialog hoja"
      aria-labelledby="eleccion-titulo"
      onClose={onCerrar}
      onClick={(e) => e.target === e.currentTarget && cerrar()}
    >
      <div className="p-5 sm:p-7">
        <div className="flex items-start gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element -- directo de Cloudinary, sin gastar el optimizador de Vercel */}
          <img src={(v.fotos[0] ?? p.foto).thumb} alt="" width={96} height={96} className="h-24 w-24 shrink-0 rounded-2xl bg-k-cream object-contain p-1.5" />
          <div className="min-w-0 flex-1">
            <h2 id="eleccion-titulo" className="font-display text-xl font-bold leading-snug sm:text-2xl">
              {p.nombre}
            </h2>
            <Link href={`/tienda/${p.id}`} className="mt-1 inline-block text-sm font-semibold text-k-green underline underline-offset-4">
              Ver más
            </Link>
          </div>
          <button type="button" onClick={cerrar} aria-label="Cerrar" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-k-cream text-xl font-bold text-k-orange">
            ×
          </button>
        </div>
        <Comprador p={p} iv={iv} onVariante={setIv} foto={foto} despues={cerrar} />
      </div>
    </dialog>
  );
}
