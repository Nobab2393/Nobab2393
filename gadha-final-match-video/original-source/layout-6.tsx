import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@fontsource/noto-sans-bengali/700.css";
import "@fontsource/noto-sans-bengali/800.css";
import "@fontsource/noto-sans-bengali/900.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "গাধাদের ফাইনাল ম্যাচ — 2D Cel-Shaded Animation Studio",
  description: "Stand-up comedy short in 2D cel-shaded animation: full body movement, expressions, lip sync, living background.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="bn">
      <body className="bg-[#0d0b1a] text-white antialiased">{children}</body>
    </html>
  );
}
