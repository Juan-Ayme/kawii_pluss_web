import type { MetadataRoute } from "next";
import { url } from "./seo";
import { getProductos } from "./tienda/datos";

// Las páginas que Google debe conocer: inicio, tienda, cada producto y las páginas legales.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const productos = await getProductos();
  return [
    { url: url("/"), priority: 1 },
    { url: url("/tienda"), priority: 0.9 },
    ...productos.map((p) => ({ url: url(`/tienda/${p.id}`), priority: 0.7 })),
    { url: url("/privacidad"), priority: 0.2 },
    { url: url("/libro-de-reclamaciones"), priority: 0.2 },
  ];
}
