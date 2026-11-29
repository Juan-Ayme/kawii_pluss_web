import type { Variante } from "./tipos";

// La base guarda solo el tono (#rrggbb). Para el pedido hace falta un nombre: se usa el más parecido.
const NOMBRES: [string, number, number, number][] = [
  ["Negro", 0, 0, 0], ["Negro", 35, 35, 35], ["Blanco", 255, 255, 255],
  ["Gris", 128, 128, 128], ["Gris claro", 200, 200, 200], ["Gris oscuro", 75, 75, 75],
  ["Rojo", 255, 0, 0], ["Rojo", 200, 30, 30], ["Guinda", 128, 0, 32],
  ["Naranja", 255, 140, 0], ["Naranja", 227, 128, 52], ["Naranja", 255, 85, 0],
  ["Amarillo", 255, 255, 0], ["Amarillo", 250, 200, 30],
  ["Crema", 251, 237, 200], ["Beige", 222, 196, 160], ["Marrón", 120, 72, 32], ["Marrón claro", 180, 120, 70],
  ["Verde claro", 144, 238, 144], ["Verde limón", 170, 255, 0], ["Verde", 0, 170, 0], ["Verde", 76, 175, 80],
  ["Verde", 26, 120, 0], ["Verde oscuro", 0, 70, 30], ["Turquesa", 0, 180, 170],
  ["Celeste", 0, 255, 255], ["Celeste", 100, 190, 255],
  ["Azul", 0, 80, 255], ["Azul", 30, 136, 229], ["Azul oscuro", 0, 0, 110],
  ["Morado", 128, 0, 128], ["Morado", 130, 60, 220], ["Lila", 200, 162, 220],
  ["Fucsia", 255, 0, 200], ["Rosado", 255, 160, 190], ["Rosado", 255, 105, 180],
];

export function nombreColor(hex: string): string {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return hex;
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255];
  let mejor = "";
  let min = Infinity;
  for (const [nombre, R, G, B] of NOMBRES) {
    // Distancia "redmean": se acerca a cómo el ojo percibe las diferencias de color.
    const rm = (r + R) / 2;
    const d = (2 + rm / 256) * (r - R) ** 2 + 4 * (g - G) ** 2 + (2 + (255 - rm) / 256) * (b - B) ** 2;
    if (d < min) [min, mejor] = [d, nombre];
  }
  return mejor;
}

/** Nombre de cada color del SKU, sin repetir: dos rojos distintos salen "Rojo 1" y "Rojo 2". */
export function nombresColores(colores: string[]): Map<string, string> {
  const base = colores.map(nombreColor);
  return new Map(
    colores.map((c, i) => {
      const repetido = base.filter((x) => x === base[i]).length > 1;
      return [c, repetido ? `${base[i]} ${base.slice(0, i + 1).filter((x) => x === base[i]).length}` : base[i]];
    }),
  );
}

export const eligeColor = (v: Variante) => v.colores.length > 1;
export const CUALQUIERA = "cualquiera";

/** Clave en el carrito: "5478" (sin color o cualquiera) o "5478:#ffff00". Cada color es una línea. */
export const claveDe = (id: number, color: string | null) =>
  color && color !== CUALQUIERA ? `${id}:${color}` : String(id);
