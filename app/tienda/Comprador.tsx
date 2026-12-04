"use client";

import { useState } from "react";
import { BotonAgregar } from "./BotonAgregar";
import { CampoCantidad } from "./CampoCantidad";
import { useTienda } from "./Carrito";
import { Precio } from "./Precio";
import { nombreVariante, precioUnidad, soles, topeDe, type Producto } from "./tipos";

type Props = {
  p: Producto;
  /** Índice de la variante elegida. */
  iv: number;
  onVariante: (i: number) => void;
  foto: () => HTMLImageElement | null | undefined;
  despues?: () => void;
};

/** Precio, opción, cantidad y botón. Se usa en la ficha y en la elección rápida de la lista. */
export function Comprador({ p, iv, onVariante, foto, despues }: Props) {
  const [cantidad, setCantidad] = useState(1);
  const { unidadesDe } = useTienda();
  const v = p.variantes[iv];
  // Lo que aún se puede agregar: el tope por stock menos lo que ya está en el carrito.
  const quedan = Math.max(0, topeDe(v) - unidadesDe(v));
  const [pidioDeMas, setPidioDeMas] = useState(false);
  const pedir = (n: number) => {
    setPidioDeMas(n > quedan);
    setCantidad(Math.max(1, Math.min(n, quedan)));
  };

  return (
    <>
      <Precio variantes={[v]} grande porAgregar={cantidad} onElegir={setCantidad} />
      <p className="mt-1 text-sm text-k-ink/60">{v.sku && `Código ${v.sku} · `}Precio con IGV</p>
      {v.ultimas && <p className="ultimas-texto">¡Últimas unidades!</p>}

      {p.variantes.length > 1 ? (
        <div className="mt-5" role="group" aria-label="Opciones">
          <p className="text-sm font-semibold">Opción</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {p.variantes.map((x, i) => (
              <button
                key={x.id}
                type="button"
                className="chip"
                aria-pressed={i === iv}
                onClick={() => {
                  onVariante(i);
                  setCantidad(1);
                  setPidioDeMas(false);
                }}
              >
                {nombreVariante(x, i)}
              </button>
            ))}
          </div>
        </div>
      ) : (
        v.nombre && <p className="mt-3">{v.nombre}</p>
      )}

      <div className="mt-7 flex flex-wrap items-center gap-3 sm:gap-4">
        <div className="cantidad" role="group" aria-label="Cantidad">
          <button type="button" onClick={() => pedir(cantidad - 1)} disabled={cantidad === 1} aria-label="Una unidad menos">−</button>
          <CampoCantidad valor={cantidad} onCambio={pedir} etiqueta="Cantidad" />
          <button type="button" onClick={() => pedir(cantidad + 1)} disabled={cantidad >= quedan} aria-label="Una unidad más">+</button>
        </div>
        <BotonAgregar
          clave={String(v.id)}
          cantidad={cantidad}
          antes={() => {
            if (quedan > 0) return true;
            setPidioDeMas(true);
            return false;
          }}
          etiqueta={`Agregar ${cantidad}`}
          producto={p.nombre}
          foto={foto}
          className="btn btn-orange btn-shine flex-1 justify-center whitespace-nowrap !px-4 tabular-nums sm:min-w-56 sm:text-lg"
          despues={() => {
            setCantidad(1);
            setPidioDeMas(false);
            despues?.();
          }}
        >
          Agregar {soles(cantidad * precioUnidad(v, unidadesDe(v) + cantidad))}
        </BotonAgregar>
      </div>
      {(pidioDeMas || (quedan === 0 && unidadesDe(v) > 0)) && (
        <p className="mt-3 text-sm font-semibold text-k-orange" role="status">
          {quedan === 0 ? "Ya tienes en tu pedido todas las que quedan." : `Solo quedan ${quedan}${unidadesDe(v) ? " más" : ""}.`}
        </p>
      )}
    </>
  );
}
