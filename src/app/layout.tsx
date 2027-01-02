import type { Metadata, Viewport } from "next";
import { Poppins } from "next/font/google";
import "./globals.css";
import { StoreProvider } from "@/context/StoreContext";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { CartDrawer } from "@/components/CartDrawer";
import { MobileAppBar } from "@/components/MobileAppBar";
import { CartRetargetingBanner } from "@/components/CartRetargetingBanner";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  themeColor: "#FFF6F1",
};

export const metadata: Metadata = {
  title: "ZAMBIA STORE — Vestiaire Atelier, Tee-shirts & Flocage Sur-Mesure",
  description:
    "Découvrez le vestiaire ZAMBIA STORE : tee-shirts classiques, oversize 260 g/m², polos piqués, flocage personnalisé, aperçu 3D WebGL et suivi de commande.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "ZAMBIA STORE",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" className={poppins.variable}>
      <head>
        <link rel="preload" as="image" href="/images/hero-zambia.jpg" fetchPriority="high" />
        <link rel="dns-prefetch" href="https://js.stripe.com" />
        <link rel="dns-prefetch" href="https://api.stripe.com" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "ClothingStore",
              name: "ZAMBIA STORE",
              url: "https://zambia-store-one.vercel.app",
              description:
                "Maison textile africaine : tee-shirts classiques, oversize 260 g/m², polos d'atelier et flocage sur-mesure en FCFA (XOF).",
              currenciesAccepted: "XOF, EUR",
              paymentAccepted: "Mobile Money, Credit Card, Bank Transfer",
              address: {
                "@type": "PostalAddress",
                addressLocality: "Cotonou",
                addressCountry: "BJ",
              },
            }),
          }}
        />
      </head>
      <body className="flex min-h-screen flex-col font-sans">
        <StoreProvider>
          <Navbar />
          <CartDrawer />
          <main className="flex-1 pb-16 lg:pb-0">{children}</main>
          <CartRetargetingBanner />
          <MobileAppBar />
          <Footer />
        </StoreProvider>
      </body>
    </html>
  );
}
