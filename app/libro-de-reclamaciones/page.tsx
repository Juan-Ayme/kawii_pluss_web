import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PaginaSimple } from "../components/PaginaSimple";
import { IconoLibro } from "../components/PieLegal";
import { LEGAL } from "../site";
import { HojaReclamacion } from "./HojaReclamacion";

export const metadata: Metadata = {
  title: "Libro de Reclamaciones | Kawii Pluss",
  description: "Registra un reclamo o una queja en el Libro de Reclamaciones virtual de Kawii Pluss.",
  alternates: { canonical: "/libro-de-reclamaciones" },
};

// Libro de Reclamaciones virtual (Código de Protección y Defensa del Consumidor, Ley 29571, y su reglamento).
// La hoja se numera y guarda en el sistema (POST /public/tienda/reclamos); el equipo la responde desde el panel.
export default function LibroDeReclamaciones() {
  // OCULTO (2026-12-02): la página responde «no encontrada». Para mostrarla, borrar esta línea
  // y descomentar el enlace en app/components/PieLegal.tsx.
  notFound();
  return (
    <PaginaSimple>
      <div className="print:hidden">
        <p className="inline-flex items-center gap-2 rounded-full bg-k-orange/10 px-3 py-1 text-sm font-semibold text-k-orange">
          <IconoLibro className="h-4 w-4" />
          Conforme al Código de Protección y Defensa del Consumidor
        </p>
        <h1 className="mt-3 font-display text-4xl font-bold md:text-5xl">Libro de Reclamaciones</h1>

        <dl className="mt-6 grid gap-1 rounded-3xl border-2 border-k-ink/10 p-5 text-sm sm:grid-cols-[9rem_1fr]">
          <dt className="text-k-ink/60">Razón social</dt>
          <dd className="font-semibold">{LEGAL.razonSocial}</dd>
          <dt className="text-k-ink/60">Nombre comercial</dt>
          <dd className="font-semibold">{LEGAL.nombreComercial}</dd>
          <dt className="text-k-ink/60">RUC</dt>
          <dd className="font-semibold">{LEGAL.ruc}</dd>
          <dt className="text-k-ink/60">Domicilio</dt>
          <dd className="font-semibold">{LEGAL.domicilio}</dd>
        </dl>

        <div className="mt-6 grid gap-3 text-sm sm:grid-cols-2">
          <p className="rounded-2xl bg-white/70 p-4">
            <strong className="block text-base">Reclamo</strong>
            No estás conforme con un producto que compraste o un servicio que te dimos.
          </p>
          <p className="rounded-2xl bg-white/70 p-4">
            <strong className="block text-base">Queja</strong>
            No estás conforme con la atención que recibiste, aunque no tenga que ver con el producto.
          </p>
        </div>
        <p className="mt-6 mb-8 text-k-ink/80">
          Llena la hoja y al enviarla te damos un número. Te respondemos por escrito en un plazo máximo de{" "}
          <strong>15 días hábiles</strong>.
        </p>
      </div>

      <HojaReclamacion />

      <div className="mt-10 space-y-2 text-xs leading-relaxed text-k-ink/60">
        <p>
          Presentar un reclamo o queja no te impide acudir a otras vías de solución de controversias ni es requisito
          previo para presentar una denuncia ante el INDECOPI.
        </p>
        <p>El proveedor debe responder el reclamo o queja en un plazo no mayor a quince (15) días hábiles.</p>
      </div>
    </PaginaSimple>
  );
}
