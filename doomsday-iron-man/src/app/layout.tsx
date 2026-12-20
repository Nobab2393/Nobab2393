import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ডুমসডে: অন্ধকারের আয়রন ম্যান",
  description: "টনি স্টার্ক মরেনি — ৯০ সেকেন্ডের মাল্টিভার্স টুইস্ট ফিল্ম।",
};

export const viewport: Viewport = {
  themeColor: "#07080c",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="bn">
      <body>{children}</body>
    </html>
  );
}
