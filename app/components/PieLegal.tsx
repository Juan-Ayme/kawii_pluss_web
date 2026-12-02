import Link from "next/link";
import { LEGAL } from "../site";

/** Libro abierto: el ícono con el que la gente reconoce el Libro de Reclamaciones. */
export function IconoLibro({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M2 4.5h6a4 4 0 0 1 4 4V20a3 3 0 0 0-3-3H2z" />
      <path d="M22 4.5h-6a4 4 0 0 0-4 4V20a3 3 0 0 1 3-3h7z" />
    </svg>
  );
}

/** Quién vende (razón social y RUC) y enlaces a Libro de Reclamaciones y privacidad. Va al pie de cada página. */
export function PieLegal({ oscuro = false }: { oscuro?: boolean }) {
  const enlace = oscuro ? "hover:text-white" : "hover:text-k-orange";
  return (
    <div
      className={`flex flex-col gap-3 text-sm sm:flex-row sm:items-center sm:justify-between ${
        oscuro ? "text-white/60" : "text-k-ink/60"
      }`}
    >
      <p>
        {LEGAL.razonSocial} · RUC {LEGAL.ruc}
      </p>
      <nav aria-label="Información legal" className="flex flex-wrap items-center gap-x-5 gap-y-2">
        {/* LIBRO DE RECLAMACIONES OCULTO (2026-12-02). Para mostrarlo: descomentar este enlace, los textos de
            app/privacidad/page.tsx y quitar el notFound() de app/libro-de-reclamaciones/page.tsx.
        <Link
          href="/libro-de-reclamaciones"
          className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 font-semibold ${
            oscuro ? "border-white/25 text-white hover:border-white" : "border-k-ink/20 text-k-ink hover:border-k-orange"
          }`}
        >
          <IconoLibro className="h-4 w-4" />
          Libro de Reclamaciones
        </Link>
        */}
        <Link href="/privacidad" className={`underline-offset-4 hover:underline ${enlace}`}>
          Política de privacidad
        </Link>
      </nav>
    </div>
  );
}

/** Pie corto para la tienda y las páginas de texto. */
export function PieSimple() {
  return (
    <footer className="border-t border-k-ink/10 px-4 py-6 sm:px-6 print:hidden">
      <div className="mx-auto max-w-7xl">
        <PieLegal />
      </div>
    </footer>
  );
}
