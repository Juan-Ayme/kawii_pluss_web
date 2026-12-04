import type { Metadata, Viewport } from "next";
import { Poppins, Fredoka } from "next/font/google";
import "./globals.css";
import { SITIO_URL } from "./seo";

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

// Redondeada, cercana a la Kaleko 105 Round del manual
const fredoka = Fredoka({
  variable: "--font-fredoka",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

export const metadata: Metadata = {
  // Base para las URL relativas (enlace canónico, imágenes al compartir). Cada página pone su propio canónico.
  metadataBase: new URL(SITIO_URL),
  title: "Kawii Pluss — De todo, para todos",
  description:
    "Kawii Pluss: importamos de todo para tu casa y tu familia. Hogar, belleza, cuidado personal, niños, limpieza, regalos y mucho más, a precios que te hacen sonreír.",
  applicationName: "Kawii Pluss",
  // Íconos: app/favicon.ico, app/icon.png y app/apple-icon.png (los pone Next solo).
  openGraph: {
    title: "Kawii Pluss — De todo, para todos",
    description: "Productos bonitos, prácticos y a buen precio. Compra en nuestra tienda web y pide por WhatsApp.",
    type: "website",
    siteName: "Kawii Pluss",
    locale: "es_PE",
  },
  // Código de Google Search Console (método «Etiqueta HTML»). Sin la variable no se pone nada.
  ...(process.env.GOOGLE_SITE_VERIFICATION && { verification: { google: process.env.GOOGLE_SITE_VERIFICATION } }),
};

export const viewport: Viewport = {
  themeColor: "#ff5500",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning: extensiones del navegador (p. ej. una que inyecta --birb-*) modifican
    // los atributos de <html> antes de que React hidrate. Solo afecta a este elemento, no a sus hijos.
    <html lang="es" className={`${poppins.variable} ${fredoka.variable} antialiased`} suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
