import type { Metadata } from "next";
import { Grilla } from "./Grilla";

export const metadata: Metadata = {
  title: "Tienda | Kawii Pluss",
  description: "Productos disponibles en Kawii Pluss con fotos y precios. Arma tu pedido y envíalo por WhatsApp.",
  alternates: { canonical: "/tienda" },
};

export default function Tienda() {
  return (
    <>
      <h1 className="font-display text-5xl font-bold md:text-7xl">
        Nuestra <span className="text-k-orange">tienda</span>
      </h1>
      <Grilla />
    </>
  );
}
