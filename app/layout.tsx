import type { Metadata, Viewport } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "Poker Hand Analyzer",
  description: "Private post-hand poker review and knowledge library",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Poker Review", statusBarStyle: "black-translucent" }
};
export const viewport: Viewport = { themeColor: "#090d14", width: "device-width", initialScale: 1 };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
