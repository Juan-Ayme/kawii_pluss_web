import { cacheLife } from "next/cache";
import type { Producto } from "./tipos";

// Solo se usa en el servidor: el navegador nunca llama al backend.
const API = process.env.TIENDA_API_URL ?? (process.env.NODE_ENV === "development" ? "http://127.0.0.1:8000" : "");

/** Catálogo público de backend_hudec. Se consulta como mucho cada 10 minutos (lo que el backend
 *  guarda en memoria), no en cada visita: así un producto agotado deja de salir pronto. */
export async function getProductos(): Promise<Producto[]> {
  "use cache";
  try {
    if (!API) throw new Error("Falta la variable TIENDA_API_URL");
    const r = await fetch(`${API}/public/tienda/catalogo`, { signal: AbortSignal.timeout(40_000) });
    if (!r.ok) throw new Error(`El catálogo respondió ${r.status}`);
    const { productos } = (await r.json()) as { productos: Producto[] };
    cacheLife({ stale: 300, revalidate: 600, expire: 86400 });
    return productos;
  } catch (e) {
    // Al compilar, un backend apagado no debe tumbar el deploy: sale vacío y se reintenta al minuto.
    // En producción se lanza el error, así Next sigue sirviendo la última versión buena.
    if (API && process.env.NEXT_PHASE !== "phase-production-build") throw e;
    console.warn("[tienda]", e);
    cacheLife("minutes");
    return [];
  }
}
