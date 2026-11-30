import type { Metadata } from "next";
import { Suspense } from "react";
import { PaginaSimple } from "../../components/PaginaSimple";
import { SocialIcons } from "../../components/Icons";
import { SITE } from "../../site";
import { soles } from "../../tienda/tipos";

// Página personal: no se indexa y no manda la URL (que lleva el token) a otros sitios.
export const metadata: Metadata = {
  title: "Mi cuenta | Kawii Pluss",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

const API = process.env.TIENDA_API_URL ?? (process.env.NODE_ENV === "development" ? "http://127.0.0.1:8000" : "");
const CLAVE = process.env.TIENDA_API_KEY ?? "";

type Linea = { nombre: string; sku: string | null; color: string | null; n: number; precio: number };
type Cuenta = {
  nombre: string;
  puntos: number | null;
  acumula: boolean | null;
  vence: string;
  pedidos: { numero: string; fecha: string; estado: string; total: number; lineas: Linea[] }[];
};

const ESTADOS: Record<string, { texto: string; clase: string }> = {
  confirmado: { texto: "Confirmado", clase: "bg-k-yellow/30 text-k-ink" },
  listo: { texto: "Listo para recoger", clase: "bg-k-green text-white" },
  entregado: { texto: "Entregado", clase: "bg-k-ink/10 text-k-ink/70" },
  cancelado: { texto: "Cancelado", clase: "bg-red-100 text-red-800" },
};

const unidades = (ls: Linea[]) => {
  const n = ls.reduce((s, l) => s + l.n, 0);
  return `${n} ${n === 1 ? "producto" : "productos"}`;
};

const fecha = (iso: string) =>
  new Intl.DateTimeFormat("es-PE", { day: "numeric", month: "short", year: "numeric", timeZone: "America/Lima" }).format(new Date(iso));

async function leerCuenta(token: string): Promise<Cuenta | "no-valido" | "error"> {
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return "no-valido";
  if (!API || !CLAVE) return "error";
  try {
    const r = await fetch(`${API}/public/tienda/cuenta/${encodeURIComponent(token)}`, {
      headers: { "X-Tienda-Key": CLAVE },
      cache: "no-store",
      signal: AbortSignal.timeout(40_000),
    });
    if (r.status === 404) return "no-valido";
    if (!r.ok) return "error";
    return (await r.json()) as Cuenta;
  } catch {
    return "error";
  }
}

function Aviso({ titulo, texto }: { titulo: string; texto: string }) {
  return (
    <div className="rounded-3xl bg-k-cream p-8 text-center">
      <h1 className="font-display text-3xl font-bold">{titulo}</h1>
      <p className="mt-3 text-k-ink/75">{texto}</p>
      <a href={`https://wa.me/${SITE.whatsapp}`} target="_blank" rel="noopener noreferrer" className="btn btn-orange mt-6">
        <SocialIcons.whatsapp className="h-6 w-6" />
        Escríbenos por WhatsApp
      </a>
    </div>
  );
}

async function Contenido({ params }: Pick<PageProps<"/mi-cuenta/[token]">, "params">) {
  const c = await leerCuenta((await params).token);
  if (c === "no-valido") {
    return <Aviso titulo="Este enlace ya no sirve" texto="Puede que haya vencido o que lo hayamos cambiado. Pídenos uno nuevo por WhatsApp." />;
  }
  if (c === "error") {
    return <Aviso titulo="No pudimos cargar tu cuenta" texto="Inténtalo de nuevo en unos minutos. Si sigue igual, escríbenos." />;
  }
  return (
    <>
      <h1 className="font-display text-4xl font-bold md:text-5xl">
        ¡Hola, <span className="text-k-orange">{c.nombre}</span>!
      </h1>

      <section className="mt-8 rounded-3xl bg-k-green p-6 text-white sm:p-8" aria-labelledby="puntos">
        <h2 id="puntos" className="text-sm font-semibold uppercase tracking-wide text-white/80">Tus puntos</h2>
        {c.puntos === null ? (
          <p className="mt-2 text-lg">No pudimos consultar tus puntos ahora. Vuelve a entrar en un rato.</p>
        ) : (
          <>
            <p className="mt-1 font-display text-6xl font-bold tabular-nums">{c.puntos.toLocaleString("es-PE")}</p>
            <p className="mt-2 text-white/85">
              {c.acumula ? "Sumas puntos en tus compras desde S/ 50." : "Tu cuenta todavía no acumula puntos. Pregúntanos por WhatsApp cómo activarlo."}
            </p>
          </>
        )}
      </section>

      <section className="mt-10" aria-labelledby="pedidos">
        <h2 id="pedidos" className="font-display text-2xl font-bold">Tus pedidos</h2>
        {c.pedidos.length === 0 ? (
          <p className="mt-3 text-k-ink/70">
            Aquí verás tus pedidos de la tienda web cuando los confirmemos. Para que aparezcan, pide con tu DNI.
          </p>
        ) : (
          <ul className="mt-4 space-y-3">
            {c.pedidos.map((p) => {
              const e = ESTADOS[p.estado] ?? { texto: p.estado, clase: "bg-k-ink/10" };
              return (
                <li key={p.numero} className="rounded-3xl border-2 border-k-ink/10 bg-white p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-bold">
                      {p.numero} <span className="font-normal text-k-ink/60">· {fecha(p.fecha)}</span>
                    </p>
                    <span className={`rounded-full px-3 py-1 text-sm font-semibold ${e.clase}`}>{e.texto}</span>
                  </div>
                  <details className="mt-2">
                    <summary className="cursor-pointer text-sm text-k-ink/70">
                      {unidades(p.lineas)} · <span className="font-bold text-k-ink tabular-nums">{soles(p.total)}</span>
                    </summary>
                    <ul className="mt-2 space-y-1 text-sm">
                      {p.lineas.map((l, i) => (
                        <li key={i} className="flex justify-between gap-3">
                          <span>{l.n} x {l.nombre}{l.color ? `, ${l.color}` : ""}</span>
                          <span className="tabular-nums">{soles(l.n * l.precio)}</span>
                        </li>
                      ))}
                    </ul>
                  </details>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <p className="mt-10 text-sm text-k-ink/60">
        Este enlace es solo para ti: no lo compartas. Vence el {fecha(c.vence)}; después pídenos uno nuevo por WhatsApp.
      </p>
    </>
  );
}

export default function MiCuenta({ params }: PageProps<"/mi-cuenta/[token]">) {
  return (
    <PaginaSimple>
      <Suspense fallback={<p className="py-24 text-center text-k-ink/60">Cargando tu cuenta…</p>}>
        <Contenido params={params} />
      </Suspense>
    </PaginaSimple>
  );
}
