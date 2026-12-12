
import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import ServiceWorkerRegister from "./service-worker-register";
const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Tap Aiwens | Global Recharge",
  description:
    "Recharge phones, send airtime, and purchase mobile data bundles worldwide with Tap Aiwens.",

  applicationName: "Tap Aiwens",

  manifest: "/manifest.webmanifest",
  icons: {
  apple: "/apple-touch-icon.png",
},

  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Tap Aiwens",
  },

  formatDetection: {
    telephone: false,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
  <ServiceWorkerRegister />
  {children}
</body>
    </html>
  );
}
