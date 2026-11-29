import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getProductos } from "../datos";
import { Detalle } from "../Detalle";

const buscar = async (id: string) => (await getProductos()).find((p) => String(p.id) === id);

export async function generateStaticParams() {
  const ids = (await getProductos()).slice(0, 200).map((p) => ({ id: String(p.id) }));
  // Next exige al menos uno; el resto se genera en su primera visita.
  return ids.length ? ids : [{ id: "0" }];
}

export async function generateMetadata({ params }: PageProps<"/tienda/[id]">): Promise<Metadata> {
  const p = await buscar((await params).id);
  if (!p) return { title: "Producto no disponible | Kawii Pluss" };
  return {
    title: `${p.nombre} | Kawii Pluss`,
    description: `${p.nombre} en Kawii Pluss. Haz tu pedido por WhatsApp.`,
    openGraph: { title: p.nombre, images: [p.foto.url] },
  };
}

async function Contenido({ params }: Pick<PageProps<"/tienda/[id]">, "params">) {
  const p = await buscar((await params).id);
  if (!p) notFound();
  return <Detalle key={p.id} p={p} />;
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
