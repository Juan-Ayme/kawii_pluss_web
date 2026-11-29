export type Foto = { url: string; thumb: string };

export type Variante = {
  id: number;
  sku: string | null;
  nombre: string | null;
  precio: number;
  fotos: Foto[];
  colores: string[];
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

export const soles = (n: number) => `S/ ${n.toFixed(2)}`;

export const nombreVariante = (v: Variante, i: number) => v.nombre ?? v.sku ?? `Opción ${i + 1}`;
