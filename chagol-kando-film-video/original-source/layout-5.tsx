import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "১৫ লাখ টাকার ছাগল কাণ্ড — 2D Cel-Shaded Animation Studio",
  description: "নাট্যরূপায়িত স্যাটায়ার: ২D সেল-শেডেড ফুল-বডি অ্যানিমেশন, লিপ-সিঙ্ক, জীবন্ত ব্যাকগ্রাউন্ড।",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="bn">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Bengali:wght@500;600;700;800;900&display=swap" rel="stylesheet" />
      </head>
      <body className="bg-[#1a0f33] text-purple-50 antialiased" style={{ fontFamily: '"Noto Sans Bengali","Hind Siliguri","Nirmala UI",system-ui,sans-serif' }}>
        {children}
      </body>
    </html>
  );
}
