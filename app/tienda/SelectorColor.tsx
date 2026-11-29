"use client";

import { CUALQUIERA, eligeColor, nombresColores } from "./colores";
import type { Variante } from "./tipos";

type Props = { v: Variante; color: string | null; falta: boolean; onElegir: (c: string) => void };

/** Un solo color: informa. Varios en el mismo SKU: se elige uno (o cualquiera). */
export function SelectorColor({ v, color, falta, onElegir }: Props) {
  if (v.colores.length === 0) return null;
  const nombres = nombresColores(v.colores);
  const muestra = (fondo: string) => <span className="muestra" style={{ background: fondo }} aria-hidden="true" />;

  if (!eligeColor(v)) {
    return (
      <p className="mt-6 flex items-center gap-2 text-sm">
        <span className="font-semibold">Color:</span>
        {muestra(v.colores[0])}
        {nombres.get(v.colores[0])}
      </p>
    );
  }

  const todos = `conic-gradient(${[...v.colores, v.colores[0]].join(", ")})`;
  return (
    <div className="mt-6" role="group" aria-label="Elige tu color">
      <p className="text-sm font-semibold">Color</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {[...v.colores, CUALQUIERA].map((c) => (
          <button key={c} type="button" className="color-opcion" aria-pressed={color === c} onClick={() => onElegir(c)}>
            {muestra(c === CUALQUIERA ? todos : c)}
            {nombres.get(c) ?? "Cualquiera"}
          </button>
        ))}
      </div>
      {falta && (
        <p role="alert" className="mt-2 text-sm font-semibold text-red-700">
          Elige un color
        </p>
      )}
    </div>
  );
}
