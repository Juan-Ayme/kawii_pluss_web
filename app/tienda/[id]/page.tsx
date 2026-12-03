import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { JsonLd } from "../../components/JsonLd";
import { url } from "../../seo";
import { getProductos } from "../datos";
import { Detalle } from "../Detalle";
import type { Producto } from "../tipos";

const buscar = async (id: string) => (await getProductos()).find((p) => String(p.id) === id);

/** Datos del producto para Google: nombre, fotos y precio en soles (uno, o el rango si tiene opciones). */
function datosProducto(p: Producto) {
  const enlace = url(`/tienda/${p.id}`);
  const fotos = [...new Set([p.foto.url, ...p.variantes.flatMap((v) => v.fotos.map((f) => f.url))])].slice(0, 10);
  const comun = { priceCurrency: "PEN", availability: "https://schema.org/InStock", url: enlace, seller: { "@id": url("/#tienda") } };
  const [v] = p.variantes;
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.nombre,
    description: `${p.nombre} en Kawii Pluss. Haz tu pedido por WhatsApp.`,
    image: fotos,
    category: p.categoria,
    url: enlace,
    ...(p.variantes.length === 1 && v.sku && { sku: v.sku }),
    offers:
      p.variantes.length === 1
        ? { "@type": "Offer", price: v.precio.toFixed(2), ...comun }
        : { "@type": "AggregateOffer", lowPrice: p.precio_min.toFixed(2), highPrice: p.precio_max.toFixed(2), offerCount: p.variantes.length, ...comun },
  };
}

export async function generateStaticParams() {
  const ids = (await getProductos()).slice(0, 200).map((p) => ({ id: String(p.id) }));
  // Next exige al menos uno; el resto se genera en su primera visita.
  return ids.length ? ids : [{ id: "0" }];
}

export async function generateMetadata({ params }: PageProps<"/tienda/[id]">): Promise<Metadata> {
  const p = await buscar((await params).id);
  if (!p) return { title: "Producto no disponible | Kawii Pluss", robots: { index: false } };
  return {
    title: `${p.nombre} | Kawii Pluss`,
    description: `${p.nombre} en Kawii Pluss. Haz tu pedido por WhatsApp.`,
    alternates: { canonical: `/tienda/${p.id}` },
    openGraph: { title: p.nombre, images: [p.foto.url], url: `/tienda/${p.id}`, siteName: "Kawii Pluss", locale: "es_PE" },
  };
}

async function Contenido({ params }: Pick<PageProps<"/tienda/[id]">, "params">) {
  const p = await buscar((await params).id);
  if (!p) notFound();
  return (
    <>
      <JsonLd datos={datosProducto(p)} />
      <Detalle key={p.id} p={p} />
    </>
  );
}

export default function PaginaProducto({ params }: PageProps<"/tienda/[id]">) {
  return (
    <>
      <Link href="/tienda" className="font-semibold text-k-orange">← Volver a la tienda</Link>
      <Suspense fallback={<p className="py-24 text-center text-k-ink/60">Cargando producto…</p>}>
        <Contenido params={params} />
      </Suspense>
    </>
  );
}
