import type { Metadata, Viewport } from "next";
import "./globals.css";
import ServiceWorker from "@/components/ServiceWorker";
export const metadata: Metadata = {
  title: "REZA WRITTING STUDIO",
  description: "A mobile-first writing, HTML editing and ebook creation studio.",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, statusBarStyle: "default", title: "Reza Studio" }
};
export const viewport: Viewport = { themeColor: "#123B78", width: "device-width", initialScale: 1, maximumScale: 1 };
export default function RootLayout({ children }: Readonly<{children: React.ReactNode}>) {
  return <html lang="bn"><body><ServiceWorker />{children}</body></html>;
}
