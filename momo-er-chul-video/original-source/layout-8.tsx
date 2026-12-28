import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "২ডি সেল-শেডেড অ্যানিমেশন স্টুডিও",
  description: "Full-body 2D cel-shaded animation studio: living backgrounds, blinks, expressions, lip sync and story gestures.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="bn">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Bengali:wght@500;700;900&display=swap" rel="stylesheet" />
      </head>
      <body className="bg-[#140c24] text-white antialiased" style={{ fontFamily: "'Noto Sans Bengali','Hind Siliguri','Nirmala UI','Vrinda',system-ui,sans-serif" }}>
        {children}
      </body>
    </html>
  );
}
