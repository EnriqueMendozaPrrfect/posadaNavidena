import { Suspense } from "react";
import type { Metadata } from "next";
import { Noto_Color_Emoji } from "next/font/google";
import { Overlay, type Modo } from "./Overlay";

// Solo se descarga en equipos sin emojis de color con banderas (p. ej. Windows).
const emoji = Noto_Color_Emoji({
  weight: "400",
  subsets: ["emoji"],
  variable: "--font-emoji",
  preload: false,
});

export const metadata: Metadata = {
  title: "Overlay · Posada Navideña",
  robots: { index: false },
};

// Fuente de navegador para OBS. Parámetros:
//   ?modo=completo        globos por toda la pantalla (predeterminado)
//   ?modo=lados&ancho=18  solo en franjas laterales de 18% cada una
//   &escala=1.2           globos más grandes
//   &demo=1               globos de prueba para acomodar la escena
export default function Pagina({ searchParams }: PageProps<"/overlay">) {
  return (
    <div className={emoji.variable}>
      <Suspense fallback={null}>
        <ConParametros searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function ConParametros({
  searchParams,
}: Pick<PageProps<"/overlay">, "searchParams">) {
  const p = await searchParams;
  const uno = (v: string | string[] | undefined) =>
    Array.isArray(v) ? v[0] : v;
  const numero = (v: string | undefined, def: number, min: number, max: number) => {
    const n = Number(v);
    return Number.isFinite(n) && v ? Math.min(max, Math.max(min, n)) : def;
  };

  const modo: Modo = uno(p.modo) === "lados" ? "lados" : "completo";
  return (
    <Overlay
      modo={modo}
      ancho={numero(uno(p.ancho), 18, 8, 40)}
      escala={numero(uno(p.escala), 1, 0.5, 2.5)}
      demo={uno(p.demo) === "1"}
    />
  );
}
