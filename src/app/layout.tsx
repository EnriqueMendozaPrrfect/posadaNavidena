import type { Metadata, Viewport } from "next";
import { Playfair_Display } from "next/font/google";
import "./globals.css";

const titulo = Playfair_Display({
  variable: "--font-titulo",
  subsets: ["latin", "latin-ext", "vietnamese"],
});

export const metadata: Metadata = {
  title: "La Posada Navideña · Reacciones",
  description: "Manda tus reacciones a la pantalla de la Posada Navideña en Temple Hill.",
};

export const viewport: Viewport = {
  themeColor: "#0f3a21",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={titulo.variable}>
      <body>{children}</body>
    </html>
  );
}
