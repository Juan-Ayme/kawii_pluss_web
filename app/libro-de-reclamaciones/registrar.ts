"use server";

import { headers } from "next/headers";

// Se ejecuta en el servidor: la clave nunca llega al navegador. El backend valida y numera la hoja.
const API = process.env.TIENDA_API_URL ?? (process.env.NODE_ENV === "development" ? "http://127.0.0.1:8000" : "");
const CLAVE = process.env.TIENDA_API_KEY ?? "";

export type Hoja = {
  tipo: "" | "reclamo" | "queja";
  nombre: string;
  tipo_doc: "DNI" | "CE" | "Pasaporte";
  num_doc: string;
  domicilio: string;
  telefono: string;
  email: string;
  menor: boolean;
  apoderado: string;
  bien: "" | "producto" | "servicio";
  monto: string;
  descripcion: string;
  pedido_web: string;
  detalle: string;
  pedido: string;
};

export type Registro =
  | { ok: true; numero: string; fecha: string; vence: string }
  | { ok: false; error: string };

// Tope por IP en esta instancia (el backend tiene además un tope global por minuto).
const POR_IP = 3;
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

const SIN_SISTEMA =
  "No pudimos registrar tu hoja en este momento. Inténtalo en unos minutos o escríbenos por WhatsApp y la registramos por ti.";

export async function registrarReclamo(h: Hoja): Promise<Registro> {
  if (!API || !CLAVE) return { ok: false, error: SIN_SISTEMA };
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "?";
  if (!permitido(ip)) {
    return { ok: false, error: "Ya enviaste varias hojas seguidas. Espera unos minutos o escríbenos por WhatsApp." };
  }
  const cuerpo = {
    tipo: texto(h?.tipo, 10),
    nombre: texto(h?.nombre, 200),
    tipo_doc: texto(h?.tipo_doc, 10),
    num_doc: texto(h?.num_doc, 20),
    domicilio: texto(h?.domicilio, 200),
    telefono: texto(h?.telefono, 20),
    email: texto(h?.email, 200) || null,
    menor: h?.menor === true,
    apoderado: texto(h?.apoderado, 200) || null,
    bien: texto(h?.bien, 10),
    monto: texto(h?.monto, 12) || null,
    descripcion: texto(h?.descripcion, 300),
    pedido_web: texto(h?.pedido_web, 20) || null,
    detalle: texto(h?.detalle, 3000),
    pedido: texto(h?.pedido, 3000),
  };
  try {
    const r = await fetch(`${API}/public/tienda/reclamos`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Tienda-Key": CLAVE },
      body: JSON.stringify(cuerpo),
      cache: "no-store",
      signal: AbortSignal.timeout(25_000),
    });
    if (r.status === 201) {
      const d = (await r.json()) as { numero: string; fecha: string; vence: string };
      return { ok: true, numero: d.numero, fecha: d.fecha, vence: d.vence };
    }
    if (r.status === 422 || r.status === 429) {
      const d = (await r.json().catch(() => null)) as { detail?: unknown } | null;
      return { ok: false, error: typeof d?.detail === "string" ? d.detail : "Revisa tus datos." };
    }
    console.warn("[reclamo] el backend respondió", r.status);
  } catch (e) {
    console.warn("[reclamo]", e);
  }
  return { ok: false, error: SIN_SISTEMA };
}
