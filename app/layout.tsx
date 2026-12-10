
import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SHYU-SOLVER",
  description: "SHYU-SOLVER — Poker Hand Analyzer",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/shyu-solver-icon-512.png",
    apple: "/shyu-solver-icon-512.png",
  },
  appleWebApp: {
    capable: true,
    title: "SHYU-SOLVER",
    statusBarStyle: "black-translucent",
  },
};

export const viewport: Viewport = {
  themeColor: "#090d14",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
