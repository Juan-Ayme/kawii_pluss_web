import Link from "next/link";
import { StickyHeader } from "../components/Interactive";
import { Logo } from "../components/Logo";
import { PieSimple } from "../components/PieLegal";
import { BotonCarrito, CarritoProvider } from "./Carrito";
import { getProductos } from "./datos";
import "./tienda.css";

export default async function TiendaLayout({ children }: LayoutProps<"/tienda">) {
  return (
    <CarritoProvider productos={await getProductos()}>
      <StickyHeader>
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" aria-label="Kawii Pluss, inicio" className="shrink-0">
            <Logo tagline={false} className="h-9 w-auto sm:h-10" />
          </Link>
          <div className="flex items-center gap-5">
            <Link href="/tienda" className="nav-link">Tienda</Link>
            <BotonCarrito />
          </div>
        </div>
      </StickyHeader>
      <main className="mx-auto min-h-[100svh] max-w-7xl px-4 pb-24 pt-28 sm:px-6 md:pt-36">{children}</main>
      <PieSimple />
    </CarritoProvider>
  );
}
