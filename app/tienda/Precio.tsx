"use client";

import { useTienda } from "./Carrito";
import { mayorDe, soles, type Variante } from "./tipos";

type Props = {
  variantes: Variante[];
  grande?: boolean;
  /** Unidades elegidas que aún no están en el carrito: el precio ya las cuenta. */
  porAgregar?: number;
  /** Si viene, los bloques se tocan: recibe cuántas unidades elegir para tener ese precio. */
  onElegir?: (cantidad: number) => void;
};

/**
 * Sin descuento, el precio solo. Con descuento, dos bloques: "1 unidad" y "Desde 3". Se resalta el que
 * corresponde a lo que ya lleva en el carrito; mientras suma, el segundo dice cuántas faltan ("Falta 1").
 */
export function Precio({ variantes, grande = false, porAgregar = 0, onElegir }: Props) {
  const { unidadesDe } = useTienda();
  const precios = variantes.map((v) => v.precio);
  const min = Math.min(...precios);
  const varios = Math.max(...precios) > min;

  const mayores = variantes.flatMap((v) => {
    const m = mayorDe(v);
    return m ? [{ ...m, normal: v.precio, enCarrito: unidadesDe(v), lleva: unidadesDe(v) + porAgregar }] : [];
  });
  const mejor = [...mayores].sort((a, b) => a.precio - b.precio)[0];

  if (!mejor) {
    return (
      <p className={`precio-solo ${grande ? "precio-grande" : ""}`}>
        {varios && "Desde "}
        {soles(min)}
      </p>
    );
  }

  // Con varias variantes cada una cuenta aparte: solo se activa si todas ya llegaron a su cantidad.
  const activo = mayores.length === variantes.length && mayores.every((m) => m.lleva >= m.desde);
  const baja = Math.round((1 - mejor.precio / mejor.normal) * 100);
  // El avance se muestra con una única variante; en la ficha, la primera unidad aún no es avance.
  const avance = variantes.length === 1 && !activo && mejor.lleva > (porAgregar ? 1 : 0);
  const faltan = mejor.desde - mejor.lleva;

  const normal = (
    <>
      <span className="bloque-cantidad">{varios ? "1 unidad desde" : "1 unidad"}</span>
      <span className="bloque-precio">{activo ? <s>{soles(min)}</s> : soles(min)}</span>
    </>
  );
  const mayor = (
    <>
      <span className="bloque-cantidad">
        {avance ? (
          <>
            <span aria-hidden="true">{faltan === 1 ? "Falta 1" : `Faltan ${faltan}`}</span>
            <span className="sr-only">{`Llevas ${mejor.lleva} de ${mejor.desde}`}</span>
          </>
        ) : (
          `Desde ${mejor.desde}`
        )}
      </span>
      <span className="bloque-precio">{soles(mejor.precio)}</span>
      <span className="bloque-marcas">
        <span className="bloque-mayorista">Mayorista</span>
        {baja > 0 && <span className="bloque-baja">-{baja}%</span>}
      </span>
    </>
  );
  const claseNormal = `bloque ${activo ? "bloque-apagado" : ""}`;
  const claseMayor = `bloque bloque-mayor ${activo ? "bloque-activo" : ""}`;

  return (
    <div className={`bloques ${grande ? "bloques-grande" : ""}`} role="group" aria-label="Precio según la cantidad">
      {onElegir ? (
        <>
          <button type="button" className={claseNormal} aria-pressed={!activo} onClick={() => onElegir(1)}>
            {normal}
          </button>
          <button
            type="button"
            className={claseMayor}
            aria-pressed={activo}
            onClick={() => onElegir(Math.max(1, mejor.desde - mejor.enCarrito))}
          >
            {mayor}
          </button>
        </>
      ) : (
        <>
          <div className={claseNormal}>{normal}</div>
          <div className={claseMayor}>{mayor}</div>
        </>
      )}
    </div>
  );
}
