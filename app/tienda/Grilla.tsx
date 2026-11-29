"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { BotonAgregar } from "./BotonAgregar";
import { useTienda } from "./Carrito";
import { claveDe, eligeColor } from "./colores";
import { Precio } from "./Precio";
import type { Producto } from "./tipos";

// Sin tildes ni mayúsculas, para que "muneca" encuentre "Muñeca".
const plano = (t: string) => t.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

const ORDENES: Record<string, (a: Producto, b: Producto) => number> = {
  "Nombre (A-Z)": (a, b) => a.nombre.localeCompare(b.nombre, "es"),
  "Menor precio": (a, b) => a.precio_min - b.precio_min,
  "Mayor precio": (a, b) => b.precio_min - a.precio_min,
};

export function Grilla() {
  const { productos } = useTienda();
  const [texto, setTexto] = useState("");
  const [categoria, setCategoria] = useState("");
  const [orden, setOrden] = useState("Nombre (A-Z)");

  const categorias = useMemo(
    () => [...new Set(productos.map((p) => p.categoria))].sort((a, b) => a.localeCompare(b, "es")),
    [productos],
  );
  const visibles = useMemo(() => {
    const palabras = plano(texto).split(/\s+/).filter(Boolean);
    return productos
      .filter((p) => {
        if (categoria && p.categoria !== categoria) return false;
        const donde = plano([p.nombre, p.categoria, ...p.variantes.map((v) => `${v.sku ?? ""} ${v.nombre ?? ""}`)].join(" "));
        return palabras.every((w) => donde.includes(w));
      })
      .sort(ORDENES[orden]);
  }, [productos, texto, categoria, orden]);

  if (productos.length === 0) {
    return <p className="py-24 text-center text-lg text-k-ink/70">Estamos preparando la tienda. ¡Vuelve en unos minutos!</p>;
  }

  return (
    <>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <label className="field flex-1">
          <span className="sr-only">Buscar productos</span>
          <input type="search" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Busca un producto" />
        </label>
        <label>
          <span className="sr-only">Ordenar por</span>
          <select
            value={orden}
            onChange={(e) => setOrden(e.target.value)}
            className="h-full w-full rounded-[14px] border-2 border-k-ink/10 bg-k-paper px-4 py-3 font-semibold"
          >
            {Object.keys(ORDENES).map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </label>
      </div>

      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Filtrar por categoría">
        {["", ...categorias].map((c) => (
          <button key={c} type="button" className="chip" aria-pressed={categoria === c} onClick={() => setCategoria(c)}>
            {c || "Todo"}
          </button>
        ))}
      </div>

      <p className="mt-6 text-sm text-k-ink/60" aria-live="polite">
        {visibles.length} {visibles.length === 1 ? "producto" : "productos"}
      </p>

      {visibles.length === 0 ? (
        <div className="py-16 text-center">
          <p className="text-lg text-k-ink/70">No encontramos productos con esa búsqueda.</p>
          <button type="button" className="btn btn-orange mt-5" onClick={() => { setTexto(""); setCategoria(""); }}>
            Ver todo
          </button>
        </div>
      ) : (
        <ul className="mt-4 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
          {visibles.map((p) => (
            <li key={p.id}>
              <Ficha p={p} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function Ficha({ p }: { p: Producto }) {
  const colores = [...new Set(p.variantes.flatMap((v) => v.colores))];
  return (
    <article className="producto group">
      <Link href={`/tienda/${p.id}`} className="block flex-1">
        <div className="producto-foto">
          {/* eslint-disable-next-line @next/next/no-img-element -- directo de Cloudinary, sin gastar el optimizador de Vercel */}
          <img src={p.foto.thumb} alt="" width={400} height={400} loading="lazy" />
        </div>
        <h2 className="mt-3 line-clamp-3 text-sm font-semibold leading-snug sm:text-base">{p.nombre}</h2>
      </Link>
      {colores.length > 0 && (
        <div className="mt-2 flex gap-1" aria-hidden="true">
          {colores.slice(0, 6).map((c) => (
            <span key={c} className="h-4 w-4 rounded-full border border-k-ink/15" style={{ background: c }} />
          ))}
        </div>
      )}
      <Precio variantes={p.variantes} />
      {p.variantes.length > 1 || eligeColor(p.variantes[0]) ? (
        <Link href={`/tienda/${p.id}`} className="btn btn-ghost mt-3 w-full justify-center !px-3 !py-2 text-sm">
          {p.variantes.length > 1 ? "Ver opciones" : "Elegir color"}
        </Link>
      ) : (
        <BotonAgregar clave={claveDe(p.variantes[0].id, null)} producto={p.nombre} contenedor="article" className="btn btn-orange mt-3 w-full justify-center !px-3 !py-2 text-sm">
          Agregar
        </BotonAgregar>
      )}
    </article>
  );
}
