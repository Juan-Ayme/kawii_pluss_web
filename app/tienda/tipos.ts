export type Foto = { url: string; thumb: string };

export type Variante = {
  id: number;
  sku: string | null;
  nombre: string | null;
  precio: number;
  /** Precio por mayor (c/u) y desde cuántas unidades del mismo SKU (sumando sus colores). Vienen juntos o ninguno. */
  precio_mayor?: number | null;
  mayor_desde?: number | null;
  fotos: Foto[];
  colores: string[];
  /** Tope del carrito según el stock (nunca más de MAX_UNIDADES). Sin el dato: MAX_UNIDADES. */
  disponible?: number;
  /** Quedan pocas: se muestra «¡Últimas unidades!». */
  ultimas?: boolean;
};

export type Producto = {
  id: number;
  nombre: string;
  departamento: string;
  categoria: string;
  precio_min: number;
  precio_max: number;
  foto: Foto;
  variantes: Variante[];
};

/** Máximo de unidades por línea del carrito. */
export const MAX_UNIDADES = 99;

/** Cuántas unidades de este SKU se pueden pedir. */
export const topeDe = (v: Variante) => Math.max(0, Math.min(v.disponible ?? MAX_UNIDADES, MAX_UNIDADES));

/** Precio por mayor, solo si se puede llegar a él con el stock que hay. */
export const mayorDe = (v: Variante) =>
  v.precio_mayor && v.mayor_desde && v.mayor_desde <= topeDe(v) ? { precio: v.precio_mayor, desde: v.mayor_desde } : null;

export const precioUnidad = (v: Variante, unidades: number) => {
  const m = mayorDe(v);
  return m && unidades >= m.desde ? m.precio : v.precio;
};

export const soles = (n: number) => `S/ ${n.toFixed(2)}`;

export const nombreVariante = (v: Variante, i: number) => v.nombre ?? v.sku ?? `Opción ${i + 1}`;
