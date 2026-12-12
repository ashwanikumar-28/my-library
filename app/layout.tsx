import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SeatMitra — Smart Library & Seat Management",
  description: "Zero-leakage shift, seat, and fee management for self-study libraries",
  manifest: "/manifest.json",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <meta name="theme-color" content="#1d4ed8" />
        <link rel="icon" href="/icon.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/icon.svg" />
      </head>
      <body className="bg-slate-50 text-slate-900">{children}</body>
    </html>
  );
}
