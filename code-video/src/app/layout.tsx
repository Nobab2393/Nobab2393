import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "মুখোশের পেছনের শাসক — 2D Cel-Shaded Animation Studio",
  description: "Live 2D cel-shaded Bangla animation: blinking, breathing, lip sync and story gestures.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="bn">
      <body className="bg-[#120e20] text-white antialiased">{children}</body>
    </html>
  );
}
