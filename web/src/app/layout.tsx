import type { Metadata, Viewport } from "next";
import { Anton, DM_Sans } from "next/font/google";
import "./globals.css";

// Fonty są pobierane przy budowaniu i serwowane z naszej domeny (bez zapytań do Google).
const anton = Anton({ variable: "--font-anton", weight: "400", subsets: ["latin", "latin-ext"] });
const dmSans = DM_Sans({ variable: "--font-dm-sans", subsets: ["latin", "latin-ext"] });

export const metadata: Metadata = {
  title: "RentCheck",
  description: "Kontrola wpłat czynszu · Rent payment tracking",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#F1F2EE", // kolor paska przeglądarki na telefonie = kolor navbara
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pl" className={`${anton.variable} ${dmSans.variable}`}>
      <body>{children}</body>
    </html>
  );
}
