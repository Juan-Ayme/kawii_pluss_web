"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CampoCantidad } from "./CampoCantidad";
import { useTienda } from "./Carrito";
import { claveDe, eligeColor } from "./colores";
import { EleccionRapida } from "./EleccionRapida";
import { Precio } from "./Precio";
import { MAX_UNIDADES, type Producto } from "./tipos";
import { volarAlCarrito } from "./volar";

export function Ficha({ p }: { p: Producto }) {
  const foto = useRef<HTMLImageElement>(null);
  const colores = [...new Set(p.variantes.flatMap((v) => v.colores))];
  const simple = p.variantes.length === 1 && !eligeColor(p.variantes[0]);

  return (
    <article className="producto group">
      <Link href={`/tienda/${p.id}`} className="block">
        <div className="producto-foto relative">
          {/* eslint-disable-next-line @next/next/no-img-element -- directo de Cloudinary, sin gastar el optimizador de Vercel */}
          <img ref={foto} src={p.foto.thumb} alt="" width={400} height={400} loading="lazy" />
          {colores.length > 0 && (
            <span className="producto-colores" aria-hidden="true">
              {colores.slice(0, 5).map((c) => (
                <i key={c} style={{ background: c }} />
              ))}
              {colores.length > 5 && <b>+{colores.length - 5}</b>}
            </span>
          )}
        </div>
        <h2 className="producto-nombre" title={p.nombre}>{p.nombre}</h2>
      </Link>
      <div className="mt-auto">
        <Precio variantes={p.variantes} />
        {simple ? <AgregarSimple p={p} foto={() => foto.current} /> : <AgregarEligiendo p={p} foto={() => foto.current} />}
      </div>
    </article>
  );
}

type Accion = { p: Producto; foto: () => HTMLImageElement | null };

/** Agrega al toque; después el botón se vuelve − n + sobre lo que hay en el carrito. */
function AgregarSimple({ p, foto }: Accion) {
  const { unidadesDe, agregar, fijar } = useTienda();
  const v = p.variantes[0];
  const clave = claveDe(v.id, null);
  const n = unidadesDe(v);
  const boton = useRef<HTMLButtonElement>(null);
  const enfocar = useRef(false);

  // Al cambiar entre "Agregar" y − n + el foco sigue en la ficha (teclado y lectores de pantalla).
  useEffect(() => {
    if (enfocar.current) boton.current?.focus({ preventScroll: true });
    enfocar.current = false;
  }, [n]);

  const sumar = () => {
    enfocar.current = n === 0;
    agregar(clave, p.nombre);
    volarAlCarrito(foto());
  };

  if (n === 0) {
    return (
      <button ref={boton} type="button" className="agregar" onClick={sumar} aria-label={`Agregar ${p.nombre}`}>
        Agregar
      </button>
    );
  }
  return (
    <div className="agregar agregar-pasos" role="group" aria-label={`Cantidad de ${p.nombre}`}>
      <button
        type="button"
        aria-label="Una unidad menos"
        onClick={() => {
          enfocar.current = n === 1;
          fijar(clave, n - 1);
        }}
      >
        −
      </button>
      <CampoCantidad valor={n} onCambio={(m) => fijar(clave, m)} etiqueta={`Cantidad de ${p.nombre}`} />
      <button ref={boton} type="button" aria-label="Una unidad más" disabled={n >= MAX_UNIDADES} onClick={sumar}>
        +
      </button>
    </div>
  );
}

/** Con color u opciones: abre la elección rápida sin salir de la lista. */
function AgregarEligiendo({ p, foto }: Accion) {
  const { unidadesDe } = useTienda();
  const [abierto, setAbierto] = useState(false);
  const n = p.variantes.reduce((s, v) => s + unidadesDe(v), 0);

  return (
    <>
      <button type="button" className="agregar" onClick={() => setAbierto(true)} aria-haspopup="dialog" aria-label={`Agregar ${p.nombre}${n ? `, llevas ${n}` : ""}`}>
        Agregar
        {n > 0 && <span className="agregar-lleva" aria-hidden="true">{n}</span>}
      </button>
      {abierto && <EleccionRapida p={p} foto={foto} onCerrar={() => setAbierto(false)} />}
    </>
  );
}
