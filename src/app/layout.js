import localFont from "next/font/local";
import Navbar from "@/components/Navbar";
import { SITE_URL } from "@/config/site";
import "./globals.css";

const inter = localFont({
  src: "../../public/fonts/inter/Inter-Variable.ttf",
  variable: "--font-inter",
  display: "swap",
});

const plusJakartaSans = localFont({
  src: "../../public/fonts/jakarta/PlusJakartaSans-Variable.ttf",
  variable: "--font-jakarta",
  display: "swap",
});

const playfairDisplay = localFont({
  src: "../../public/fonts/playfair/PlayfairDisplay-Variable.ttf",
  variable: "--font-playfair",
  display: "swap",
});

const aeonikRegular = localFont({
  src: "../../public/fonts/aeonik/Aeonik-Regular.ttf",
  variable: "--font-aeonik-regular",
  display: "swap",
});

const aeonikMedium = localFont({
  src: "../../public/fonts/aeonik/Aeonik-Medium.ttf",
  variable: "--font-aeonik-medium",
  display: "swap",
});

const aeonikBold = localFont({
  src: "../../public/fonts/aeonik/Aeonik-Bold.ttf",
  variable: "--font-aeonik-bold",
  display: "swap",
});

const aeonikLight = localFont({
  src: "../../public/fonts/aeonik/Aeonik-Light.ttf",
  variable: "--font-aeonik-light",
  display: "swap",
});

const META_LOGO = "/Group-1410097144.svg";

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Pintree",
    template: "%s | Pintree",
  },
  description:
    "Pintree — a social platform for meaningful connections, communities, and discovery.",
  // "./" resolves to the current page, so every page names itself as the original.
  alternates: { canonical: "./" },
  icons: {
    icon: [{ url: META_LOGO, type: "image/svg+xml" }],
    shortcut: META_LOGO,
    apple: META_LOGO,
  },
  openGraph: {
    type: "website",
    siteName: "Pintree",
  },
  twitter: {
    card: "summary_large_image",
  },
};

// Tells Google the site's name, logo and official profiles.
const STRUCTURED_DATA = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: "Pintree",
      url: `${SITE_URL}/`,
      logo: `${SITE_URL}${META_LOGO}`,
      sameAs: [
        "https://www.facebook.com/pintreeofficial",
        "https://www.instagram.com/pintree_official",
        "https://play.google.com/store/apps/details?id=com.mcabee.pintree",
      ],
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      name: "Pintree",
      alternateName: ["Pintree App", "pintree.co"],
      url: `${SITE_URL}/`,
      publisher: { "@id": `${SITE_URL}/#organization` },
    },
  ],
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200"
        />
      </head>
      <body
        className={`bg-white ${inter.variable} ${plusJakartaSans.variable} ${playfairDisplay.variable} ${aeonikRegular.variable} ${aeonikMedium.variable} ${aeonikBold.variable} ${aeonikLight.variable} antialiased`}
      >
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(STRUCTURED_DATA).replace(/</g, "\\u003c"),
          }}
        />
        <Navbar />
        {children}
      </body>
    </html>
  );
}
