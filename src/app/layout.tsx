import { AuthProvider } from "@/features/auth/AuthContext";
import { AuthModal } from "@/features/auth/components/AuthModal";
import { PwaProvider } from "@/features/pwa/components/PwaManager";
import { PricingModal } from "@/features/subscription/components/PricingModal";
import { SubscriptionProvider } from "@/features/subscription/SubscriptionContext";
import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "App Ruido · Protocolo de Medición Laboral (Res. S.R.T. N° 85/12)",
  description:
    "Sistema PWA de cálculo de exposición al ruido laboral, Protocolo oficial Res. S.R.T. N° 85/12, exportación PDF/Excel y Agente de IA documental estricto para suscriptores Pro.",
  applicationName: "App Ruido SRT",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "App Ruido SRT",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0f172a",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body className="min-h-screen antialiased overflow-x-clip">
        <PwaProvider>
          <AuthProvider>
            <SubscriptionProvider>
              {children}
              <PricingModal />
              <AuthModal />
            </SubscriptionProvider>
          </AuthProvider>
        </PwaProvider>
      </body>
    </html>
  );
}
