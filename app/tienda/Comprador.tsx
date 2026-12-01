"use client";

import { useState } from "react";
import { BotonAgregar } from "./BotonAgregar";
import { CampoCantidad } from "./CampoCantidad";
import { useTienda } from "./Carrito";
import { claveDe, CUALQUIERA, eligeColor, nombresColores } from "./colores";
import { Precio } from "./Precio";
import { SelectorColor } from "./SelectorColor";
import { MAX_UNIDADES, nombreVariante, precioUnidad, soles, type Producto } from "./tipos";

type Props = {
  p: Producto;
  /** Índice de la variante elegida. */
  iv: number;
  onVariante: (i: number) => void;
  foto: () => HTMLImageElement | null | undefined;
  despues?: () => void;
};

/** Precio, opción, color, cantidad y botón. Se usa en la ficha y en la elección rápida de la lista. */
export function Comprador({ p, iv, onVariante, foto, despues }: Props) {
  const [color, setColor] = useState<string | null>(null);
  const [falta, setFalta] = useState(false);
  const [cantidad, setCantidad] = useState(1);
  const { unidadesDe } = useTienda();
  const v = p.variantes[iv];

  return (
    <>
      <Precio variantes={[v]} grande porAgregar={cantidad} onElegir={setCantidad} />
      <p className="mt-1 text-sm text-k-ink/60">{v.sku && `${v.sku} · `}IGV incluido</p>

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
                  setColor(null);
                  setFalta(false);
                  setCantidad(1);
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

      <SelectorColor
        key={v.id}
        v={v}
        color={color}
        falta={falta}
        onElegir={(c) => {
          setColor(c);
          setFalta(false);
        }}
      />

      <div className="mt-7 flex flex-wrap items-center gap-3 sm:gap-4">
        <div className="cantidad" role="group" aria-label="Cantidad">
          <button type="button" onClick={() => setCantidad((n) => Math.max(1, n - 1))} disabled={cantidad === 1} aria-label="Una unidad menos">−</button>
          <CampoCantidad valor={cantidad} onCambio={setCantidad} etiqueta="Cantidad" />
          <button type="button" onClick={() => setCantidad((n) => Math.min(MAX_UNIDADES, n + 1))} disabled={cantidad === MAX_UNIDADES} aria-label="Una unidad más">+</button>
        </div>
        <BotonAgregar
          clave={claveDe(v.id, color)}
          cantidad={cantidad}
          etiqueta={`Agregar ${cantidad}`}
          producto={color && color !== CUALQUIERA ? `${p.nombre}, color ${nombresColores(v.colores).get(color)}` : p.nombre}
          foto={foto}
          className="btn btn-orange btn-shine flex-1 justify-center whitespace-nowrap !px-4 tabular-nums sm:min-w-56 sm:text-lg"
          antes={() => {
            const ok = !eligeColor(v) || color !== null;
            setFalta(!ok);
            return ok;
          }}
          despues={() => {
            setCantidad(1);
            despues?.();
          }}
        >
          Agregar {soles(cantidad * precioUnidad(v, unidadesDe(v) + cantidad))}
        </BotonAgregar>
      </div>
    </>
  );
}
