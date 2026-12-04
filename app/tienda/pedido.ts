"use server";

import { headers } from "next/headers";

// Se ejecuta en el servidor: la clave nunca llega al navegador. El backend recalcula los precios.
const API = process.env.TIENDA_API_URL ?? (process.env.NODE_ENV === "development" ? "http://127.0.0.1:8000" : "");
const CLAVE = process.env.TIENDA_API_KEY ?? "";

export type DatosPedido = {
  nombre: string;
  telefono: string;
  dni: string;
  acepta: boolean;
  items: { variante_id: number; n: number; color: string | null }[];
};

export type LineaPedido = { nombre: string; sku: string | null; color: string | null; n: number; precio: number };

export type Resultado =
  | { ok: true; numero: string; total: number; lineas: LineaPedido[] }
  // reintentar: el backend no respondió; el pedido igual se puede mandar por WhatsApp sin número.
  | { ok: false; error: string; reintentar: boolean };

// Tope por IP en esta instancia (el backend tiene además su tope por celular y uno global).
const POR_IP = 5;
const vistos = new Map<string, number[]>();

function permitido(ip: string) {
  const ahora = Date.now();
  const recientes = (vistos.get(ip) ?? []).filter((t) => ahora - t < 10 * 60_000);
  if (vistos.size > 5_000) vistos.clear();
  if (recientes.length >= POR_IP) return false;
  vistos.set(ip, [...recientes, ahora]);
  return true;
}

const texto = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");

export async function crearPedido(datos: DatosPedido): Promise<Resultado> {
  if (!API || !CLAVE) return { ok: false, error: "Tienda sin configurar", reintentar: true };
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "?";
  if (!permitido(ip)) {
    return { ok: false, error: "Enviaste varios pedidos seguidos. Espera unos minutos o escríbenos directo por WhatsApp.", reintentar: false };
  }
  const items = Array.isArray(datos?.items) ? datos.items.slice(0, 60) : [];
  const cuerpo = {
    nombre: texto(datos?.nombre, 120) || null,
    telefono: texto(datos?.telefono, 20),
    dni: texto(datos?.dni, 12) || null,
    acepta_politica: datos?.acepta === true,
    items: items.map((i) => ({
      variante_id: Number(i?.variante_id) | 0,
      n: Number(i?.n) | 0,
      color: texto(i?.color, 40) || null,
    })),
  };
  try {
    const r = await fetch(`${API}/public/tienda/pedidos`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Tienda-Key": CLAVE },
      body: JSON.stringify(cuerpo),
      cache: "no-store",
      signal: AbortSignal.timeout(25_000),
    });
    if (r.status === 201) {
      const d = (await r.json()) as { numero: string; total: number; lineas: LineaPedido[] };
      return { ok: true, ...d };
    }
    // 409: ya no alcanza el stock de algo (el mensaje dice de qué y cuántos quedan).
    if (r.status === 409 || r.status === 422 || r.status === 429) {
      const d = (await r.json().catch(() => null)) as { detail?: unknown } | null;
      const error = typeof d?.detail === "string" ? d.detail : "Revisa tus datos.";
      return { ok: false, error, reintentar: false };
    }
    console.warn("[pedido] el backend respondió", r.status);
  } catch (e) {
    console.warn("[pedido]", e);
  }
  return { ok: false, error: "No pudimos registrar el pedido", reintentar: true };
}
