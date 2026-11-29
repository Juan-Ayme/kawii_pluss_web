"use client";

import { useEffect, useRef, useState } from "react";
import { useTienda } from "./Carrito";
import { volarAlCarrito } from "./volar";

type Props = {
  /** Clave del carrito: SKU y color (ver claveDe). */
  clave: string;
  producto: string;
  /** Elemento que contiene la foto que vuela al carrito. */
  contenedor: string;
  className: string;
  cantidad?: number;
  /** Se llama después de agregar. */
  despues?: () => void;
  /** Devuelve false para no agregar (por ejemplo, si falta elegir el color). */
  antes?: () => boolean;
  /** Nombre de la acción para lectores de pantalla, si el texto visible lleva algo más. */
  etiqueta?: string;
  children: React.ReactNode;
};

export function BotonAgregar({ clave, producto, contenedor, className, cantidad = 1, antes, despues, etiqueta, children }: Props) {
  const { agregar } = useTienda();
  const [listo, setListo] = useState(false);
  const espera = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(espera.current), []);

  return (
    <button
      type="button"
      className={className}
      aria-label={`${etiqueta ?? "Agregar"}: ${producto}`}
      onClick={(e) => {
        if (antes && !antes()) return;
        agregar(clave, producto, cantidad);
        despues?.();
        volarAlCarrito(e.currentTarget.closest(contenedor)?.querySelector<HTMLImageElement>(".producto-foto img"));
        setListo(true);
        clearTimeout(espera.current);
        espera.current = setTimeout(() => setListo(false), 1400);
      }}
    >
      {listo ? "Agregado ✓" : children}
    </button>
  );
}
