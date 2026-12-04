import type { Metadata } from "next";
import { PaginaSimple } from "../components/PaginaSimple";
import { LEGAL, SITE } from "../site";

export const metadata: Metadata = {
  title: "Política de privacidad | Kawii Pluss",
  description: "Cómo Kawii Pluss usa y protege los datos que nos das al hacer un pedido.",
  alternates: { canonical: "/privacidad" },
};

const H2 = ({ children }: { children: React.ReactNode }) => (
  <h2 className="mt-10 font-display text-2xl font-bold text-k-orange">{children}</h2>
);

export default function Privacidad() {
  const wa = `+${SITE.whatsapp.slice(0, 2)} ${SITE.whatsapp.slice(2)}`;
  return (
    <PaginaSimple>
      <h1 className="font-display text-4xl font-bold md:text-5xl">Política de privacidad</h1>
      <p className="mt-2 text-sm text-k-ink/60">Versión {LEGAL.politicaVersion}</p>

      <div className="mt-6 space-y-4 leading-relaxed text-k-ink/85">
        <p>
          En {SITE.name} cuidamos los datos que nos das al hacer un pedido en nuestra tienda web. Esta política
          cumple la Ley N.º 29733, Ley de Protección de Datos Personales, y su reglamento.
        </p>

        <H2>Quién es responsable</H2>
        <p>
          {LEGAL.razonSocial} ({LEGAL.nombreComercial}), RUC {LEGAL.ruc}, con domicilio en {LEGAL.domicilio}. Tus
          datos se guardan en nuestro banco de datos de clientes
          {LEGAL.bancoDeDatos
            ? `, inscrito ante la Autoridad Nacional de Protección de Datos Personales con el código ${LEGAL.bancoDeDatos}`
            : ""}
          .
        </p>

        <H2>Qué datos pedimos</H2>
        <ul className="list-disc space-y-1 pl-6">
          <li>Tu número de celular (WhatsApp).</li>
          <li>
            Tu DNI, para reconocerte como cliente y que sumes y veas tus puntos. Si prefieres no darlo, en su lugar
            nos das tu nombre.
          </li>
          <li>Lo que pides: productos, cantidades y precios.</li>
          <li>
            Si pides envío: tu departamento, provincia y distrito y, si quieres, una referencia (la agencia o un
            lugar cerca).
          </li>
          {/* LIBRO DE RECLAMACIONES OCULTO (ver app/components/PieLegal.tsx)
          <li>
            Si registras un reclamo o una queja en nuestro{" "}
            <a href="/libro-de-reclamaciones" className="font-semibold text-k-orange underline underline-offset-4">
              Libro de Reclamaciones
            </a>
            : los datos que pide la hoja (nombre, documento, domicilio, teléfono y, si quieres, tu correo).
          </li>
          */}
        </ul>
        <p>
          Con tu DNI buscamos tu ficha de cliente en nuestro sistema de ventas para atender tu pedido y tus puntos. Ese
          dato solo lo ve nuestro equipo: la web no muestra a nadie el nombre que corresponde a un DNI.
        </p>
        <p>
          El destino y la referencia del envío solo viajan en tu mensaje de WhatsApp: no los guardamos en nuestro
          sistema. En la web no pedimos datos de pago: el pago y la dirección exacta los coordinamos contigo por
          WhatsApp.
        </p>

        <H2>Para qué los usamos</H2>
        <ul className="list-disc space-y-1 pl-6">
          <li>Registrar y atender tu pedido, y avisarte por WhatsApp cómo va.</li>
          <li>Mostrarte tus puntos y tus pedidos en tu enlace personal, si nos das tu DNI.</li>
          {/* LIBRO DE RECLAMACIONES OCULTO
          <li>Atender y responder tu reclamo o queja, como manda el Código de Protección y Defensa del Consumidor.</li>
          */}
        </ul>
        <p>No vendemos ni compartimos tus datos para publicidad de terceros.</p>

        <H2>Con quién se comparten</H2>
        <p>
          Solo con los servicios que hacen funcionar la tienda, que los guardan por encargo nuestro: el sistema de
          ventas Bsale (donde se registran tus compras y puntos), Vercel y Render (servidores de la web), Neon (base
          de datos) y WhatsApp (mensajes). Algunos de estos servicios guardan la información en servidores de
          Estados Unidos; al aceptar esta política autorizas ese envío.
        </p>

        <H2>Cuánto tiempo los guardamos</H2>
        <p>
          Los pedidos, hasta 2 años desde que los haces.{" "}
          {/* LIBRO DE RECLAMACIONES OCULTO: Las hojas de reclamación, 2 años como mínimo, porque la ley nos obliga a conservarlas. */}
          El enlace personal vence a los 90 días y puedes pedirnos que
          lo anulemos antes. Tu navegador recuerda tu nombre, celular y el destino y la referencia de envío para tu
          próximo pedido; puedes borrarlos
          limpiando los datos del sitio en tu navegador.
        </p>

        <H2>Tus derechos</H2>
        <p>
          Puedes pedirnos acceder a tus datos, corregirlos, borrarlos u oponerte a que los usemos (derechos ARCO), y
          retirar tu consentimiento cuando quieras. Escríbenos {LEGAL.correo ? `a ${LEGAL.correo} o ` : ""}por WhatsApp al {wa}. Te
          respondemos en los plazos que fija la ley. Si no estás conforme con la respuesta, puedes acudir a la
          Autoridad Nacional de Protección de Datos Personales del Ministerio de Justicia y Derechos Humanos.
        </p>

        <H2>Cómo los protegemos</H2>
        <p>
          La web no guarda contraseñas. Tu enlace personal es un código aleatorio que solo tú recibes por WhatsApp y
          muestra lo mínimo: tu nombre, tus puntos y tus pedidos. No lo compartas: quien lo tenga podrá verlos.
        </p>
      </div>
    </PaginaSimple>
  );
}
