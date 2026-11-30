import { cacheLife } from "next/cache";
import type { Producto } from "./tipos";

// Solo se usa en el servidor: el navegador nunca llama al backend.
const API = process.env.TIENDA_API_URL ?? (process.env.NODE_ENV === "development" ? "http://127.0.0.1:8000" : "");

const COMPILANDO = process.env.NEXT_PHASE === "phase-production-build";

/** Pide el catálogo. Al publicar, Render (plan gratis) puede estar dormido y tardar ~1 min en
 *  despertar: se reintenta para no publicar la tienda vacía. */
async function traerCatalogo(): Promise<Producto[]> {
  const intentos = COMPILANDO ? 2 : 1; // 2 × 60 s: cabe en staticPageGenerationTimeout (next.config)
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(`${API}/public/tienda/catalogo`, { signal: AbortSignal.timeout(COMPILANDO ? 60_000 : 40_000) });
      if (!r.ok) throw new Error(`El catálogo respondió ${r.status}`);
      return ((await r.json()) as { productos: Producto[] }).productos;
    } catch (e) {
      if (i >= intentos) throw e;
      console.warn(`[tienda] intento ${i} sin catálogo, reintentando`, e);
    }
  }
}

/** Catálogo público de backend_hudec. Se consulta como mucho una vez por hora, no en cada visita. */
export async function getProductos(): Promise<Producto[]> {
  "use cache";
  try {
    if (!API) throw new Error("Falta la variable TIENDA_API_URL");
    const productos = await traerCatalogo();
    cacheLife({ stale: 300, revalidate: 3600, expire: 86400 });
    return productos;
  } catch (e) {
    // Al compilar, un backend apagado no debe tumbar el deploy: sale vacío y se reintenta al minuto.
    // En producción se lanza el error, así Next sigue sirviendo la última versión buena.
    if (API && !COMPILANDO) throw e;
    console.warn("[tienda]", e);
    cacheLife("minutes");
    return [];
  }
}
