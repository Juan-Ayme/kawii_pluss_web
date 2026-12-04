"use client";

import { useState } from "react";
import { MAX_UNIDADES } from "./tipos";

/** Número de unidades que se puede escribir (además de los botones − y +).
 *  Mientras se escribe se acepta vacío; al salir del campo o con Enter queda entre 1 y 99.
 *  El tope por stock lo pone quien recibe el número (así puede avisar «Solo quedan N»). */
export function CampoCantidad({
  valor,
  onCambio,
  etiqueta,
  className = "",
}: {
  valor: number;
  onCambio: (n: number) => void;
  etiqueta: string;
  className?: string;
}) {
  const [texto, setTexto] = useState<string | null>(null); // null: muestra `valor`

  const fijar = () => {
    if (texto === null) return;
    const n = Number.parseInt(texto, 10);
    if (Number.isFinite(n) && n >= 1) onCambio(Math.min(n, MAX_UNIDADES));
    setTexto(null);
  };

  return (
    <input
      type="text"
      inputMode="numeric"
      enterKeyHint="done"
      autoComplete="off"
      maxLength={2}
      aria-label={etiqueta}
      className={`num-cantidad ${className}`}
      value={texto ?? String(valor)}
      onFocus={(e) => e.currentTarget.select()}
      onChange={(e) => setTexto(e.target.value.replace(/\D/g, "").slice(0, 2))}
      onBlur={fijar}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          e.currentTarget.blur();
        } else if (e.key === "Escape") {
          setTexto(null);
        }
      }}
    />
  );
}
