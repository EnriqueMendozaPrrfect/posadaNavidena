import type { Metadata } from "next";
import { QR } from "./QR";

export const metadata: Metadata = {
  title: "QR · Posada Navideña",
  robots: { index: false },
};

// Muestra el QR de la página del público y deja descargarlo como PNG.
// Usa la dirección de este sitio; con ?url=https://… se puede poner otra.
export default function Pagina() {
  return <QR />;
}
