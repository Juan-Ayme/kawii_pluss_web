import Link from "next/link";
import { StickyHeader } from "./Interactive";
import { Logo } from "./Logo";
import { PieSimple } from "./PieLegal";

/** Cabecera y ancho de lectura para páginas de texto (privacidad, mi cuenta, libro de reclamaciones). */
export function PaginaSimple({ children }: { children: React.ReactNode }) {
  return (
    <>
      <StickyHeader>
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" aria-label="Kawii Pluss, inicio" className="shrink-0">
            <Logo tagline={false} className="h-9 w-auto sm:h-10" />
          </Link>
          <Link href="/tienda" className="nav-link">Tienda</Link>
        </div>
      </StickyHeader>
      <main className="mx-auto min-h-[100svh] max-w-3xl px-4 pb-24 pt-28 sm:px-6 md:pt-36">{children}</main>
      <PieSimple />
    </>
  );
}
