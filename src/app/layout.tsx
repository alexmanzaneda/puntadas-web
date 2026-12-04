import type { Metadata } from "next";
import { Cormorant_Garamond, DM_Sans } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { config as faConfig } from "@fortawesome/fontawesome-svg-core";
import "@fortawesome/fontawesome-svg-core/styles.css";
import "./globals.css";

import Navbar from "@/components/layout/Navbar";
import RevealObserver from "@/components/layout/RevealObserver";
import TouchPress from "@/components/layout/TouchPress";
import { INSTAGRAM_URL } from "@/lib/constants";

// Iconos de Font Awesome: el CSS se importa arriba, así que no hace falta que lo inyecte en cada render
faConfig.autoAddCss = false;

// Serif fina para el nombre de la marca y los títulos (se mantiene); sans geométrica y ligera para leer (ver DESIGN.md)
const display = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["300", "400", "500"],
  style: ["normal", "italic"],
  variable: "--font-display",
});

const text = DM_Sans({
  subsets: ["latin"],
  weight: ["300", "400", "500"],
  variable: "--font-text",
});

// Las páginas se generan una vez y se renuevan como mucho cada hora con los datos del catálogo.
// Tiene que ser un número escrito aquí (Next no acepta una constante importada); igual que CATALOG_REVALIDATE.
export const revalidate = 3600;

export const metadata: Metadata = {
  metadataBase: new URL("https://puntadasbcn.com"),
  // Título y descripción de la home; cada página pone los suyos
  title: "Bolsos y accesorios cosidos a mano en Barcelona | Puntadas",
  description: "Bolsos, neceseres, correas y accesorios cosidos a mano en Barcelona, una pieza cada vez. Elige la tela, añade tu nombre y encárgalo por WhatsApp.",
  keywords: ["bolsos artesanales", "bolsos barcelona", "accesorios hechos a mano", "neceseres personalizados", "correas para móvil", "bolsos ganchillo"],
  authors: [{ name: "Puntadas" }],
  openGraph: {
    type: "website",
    locale: "es_ES",
    // Sin url: la heredarían todas las páginas sin openGraph propio. La dirección de cada página va en su canonical
    siteName: "puntadasbcn",
    title: "Bolsos y accesorios cosidos a mano en Barcelona | Puntadas",
    description: "Bolsos, neceseres, correas y accesorios cosidos a mano en Barcelona, una pieza cada vez.",
    // La imagen al compartir sale de src/app/opengraph-image.jpg (1200×630)
  },
  twitter: {
    card: "summary_large_image",
    title: "Bolsos y accesorios cosidos a mano en Barcelona | Puntadas",
    description: "Bolsos, neceseres, correas y accesorios cosidos a mano en Barcelona, una pieza cada vez.",
  },
  icons: {
    // Se generan con `node marca/generar.mjs` (DESIGN.md §11)
    icon: [
      { url: "/favicon.ico", sizes: "48x48" },
      { url: "/icon.svg", type: "image/svg+xml" },
    ],
    apple: "/apple-touch-icon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Datos estructurados para Google: el nombre del sitio («puntadasbcn» en lugar del dominio encima de
  // cada resultado) y la marca, enlazada a su Instagram. No hay tienda física: Organization, no LocalBusiness.
  const schemaOrgJSONLD = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": "https://puntadasbcn.com/#website",
        url: "https://puntadasbcn.com/",
        name: "puntadasbcn",
        alternateName: ["Puntadas", "Puntadas BCN"],
        inLanguage: "es-ES",
        publisher: { "@id": "https://puntadasbcn.com/#organization" },
      },
      {
        "@type": "Organization",
        "@id": "https://puntadasbcn.com/#organization",
        name: "puntadasbcn",
        alternateName: ["Puntadas", "Puntadas BCN"],
        description: "Bolsos, neceseres, correas y accesorios cosidos a mano en Barcelona, por encargo.",
        url: "https://puntadasbcn.com/",
        logo: {
          "@type": "ImageObject",
          url: "https://puntadasbcn.com/logo.png",
          width: 512,
          height: 512,
        },
        address: {
          "@type": "PostalAddress",
          addressLocality: "Barcelona",
          addressCountry: "ES",
        },
        sameAs: [INSTAGRAM_URL],
        contactPoint: {
          "@type": "ContactPoint",
          contactType: "customer service",
          url: "https://puntadasbcn.com/contacto",
          availableLanguage: "es",
        },
      },
    ],
  };

  return (
    <html lang="es" className={`${display.variable} ${text.variable}`} suppressHydrationWarning>
      <head>
        {/* Marca que hay JavaScript: solo entonces se ocultan los elementos que entran con animación */}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
        {/* JSON-LD Schema */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schemaOrgJSONLD) }}
        />
      </head>
      <body className="bg-paper font-sans text-body text-ink">
        {/* Navbar siempre visible */}
        <Navbar />

        {/* Contenido de la página */}
        {children}
        <RevealObserver />
        <TouchPress />

        {/* Analítica de visitas (sin cookies) */}
        <Analytics />
      </body>
    </html>
  );
}