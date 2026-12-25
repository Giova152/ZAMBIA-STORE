import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { StoreProvider } from "@/context/StoreContext";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { CartDrawer } from "@/components/CartDrawer";
import { MobileAppBar } from "@/components/MobileAppBar";
import { CartRetargetingBanner } from "@/components/CartRetargetingBanner";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  themeColor: "#0A0A0B",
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
    <html lang="fr" className={`${plusJakarta.variable} ${spaceGrotesk.variable}`}>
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
