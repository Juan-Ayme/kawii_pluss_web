import { LEGAL, SITE } from "./site";

// Solo para el servidor (metadatos, robots, sitemap y datos para Google): las variables no llegan al navegador.

// Dirección pública de la web. SITIO_URL manda si está puesta (ej. https://www.kawiipluss.pe); si no, en
// Vercel se usa el dominio de producción del proyecto (VERCEL_PROJECT_PRODUCTION_URL, sin «https://»).
const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
export const SITIO_URL = (process.env.SITIO_URL || (vercel ? `https://${vercel}` : "http://localhost:3000")).replace(/\/+$/, "");

/** URL completa de una ruta del sitio. */
export const url = (ruta = "/") => new URL(ruta, SITIO_URL).toString();

// Cómo puede escribir la gente la marca al buscarla. Google los usa para reconocer el nombre del sitio.
const NOMBRES = ["kawiipluss", LEGAL.nombreComercial, `${SITE.name} Ayacucho`];

/** Datos de la marca para Google (página de inicio): el sitio web y la tienda, con su dirección y redes. */
export const datosMarca = () => ({
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": url("/#sitio"),
      url: url("/"),
      name: SITE.name,
      alternateName: NOMBRES,
      inLanguage: "es-PE",
      publisher: { "@id": url("/#tienda") },
    },
    {
      "@type": "Store",
      "@id": url("/#tienda"),
      name: SITE.name,
      alternateName: NOMBRES,
      legalName: LEGAL.razonSocial,
      slogan: SITE.slogan,
      url: url("/"),
      logo: url("/brand/logo.svg"),
      image: url("/brand/logo.svg"),
      telephone: `+${SITE.whatsapp}`,
      // La misma dirección de LEGAL.domicilio, por partes.
      address: {
        "@type": "PostalAddress",
        streetAddress: "Av. Mariscal Andrés Avelino Cáceres 691, 2.º nivel (frente al Parque Magdalena)",
        addressLocality: "Huamanga",
        addressRegion: "Ayacucho",
        addressCountry: "PE",
      },
      areaServed: "PE",
      currenciesAccepted: "PEN",
      sameAs: SITE.social.map((s) => s.url),
    },
  ],
});
