"use client";

import { useEffect, useRef, useState } from "react";
import { useTienda } from "./Carrito";
import { volarAlCarrito } from "./volar";

type Props = {
  /** Clave del carrito: SKU y color (ver claveDe). */
  clave: string;
  producto: string;
  /** La foto que vuela al carrito. */
  foto: () => HTMLImageElement | null | undefined;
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

export function BotonAgregar({ clave, producto, foto, className, cantidad = 1, antes, despues, etiqueta, children }: Props) {
  const { agregar } = useTienda();
  const [listo, setListo] = useState(false);
  const espera = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(espera.current), []);

  return (
    <button
      type="button"
      className={className}
      aria-label={`${etiqueta ?? "Agregar"}: ${producto}`}
      onClick={() => {
        if (antes && !antes()) return;
        agregar(clave, producto, cantidad);
        despues?.(); // primero se cierra la ventana (si la hay): la foto volaría por detrás
        volarAlCarrito(foto());
        setListo(true);
        clearTimeout(espera.current);
        espera.current = setTimeout(() => setListo(false), 1400);
      }}
    >
      {listo ? "Agregado ✓" : children}
    </button>
  );
}
