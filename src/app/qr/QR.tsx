"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import QRCode from "qrcode";
import estilos from "./qr.module.css";

const ANCHO = 1080;
const ALTO = 1350;
const PAPEL = ["#e8417a", "#f7b500", "#1fb5a8", "#f26b1d", "#8e44ad", "#2e9e4f"];

// La dirección de la página del público: la de este sitio, o ?url=… para otra.
function leerDestino() {
  const otra = new URLSearchParams(window.location.search).get("url");
  return otra || `${window.location.origin}/`;
}
const sinSuscripcion = () => () => {};

function fuenteTitulo() {
  const v = getComputedStyle(document.documentElement).getPropertyValue("--font-titulo");
  return v.trim() || "Georgia, serif";
}

function rectRedondo(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
}

/** Dibuja la imagen completa (la misma que se descarga). */
async function dibujar(lienzo: HTMLCanvasElement, destino: string) {
  await document.fonts.ready;
  const c = lienzo.getContext("2d")!;
  lienzo.width = ANCHO;
  lienzo.height = ALTO;

  // Fondo verde como las portadas del evento.
  const fondo = c.createRadialGradient(ANCHO / 2, -200, 100, ANCHO / 2, 0, ALTO);
  fondo.addColorStop(0, "#2a5a36");
  fondo.addColorStop(1, "#0f3a21");
  c.fillStyle = fondo;
  c.fillRect(0, 0, ANCHO, ALTO);

  // Papel picado arriba.
  const n = 12;
  const w = ANCHO / n;
  for (let i = 0; i < n; i++) {
    c.fillStyle = PAPEL[i % PAPEL.length];
    c.beginPath();
    c.moveTo(i * w + 3, 0);
    c.lineTo((i + 1) * w - 3, 0);
    // Borde de abajo en zigzag, de derecha a izquierda.
    for (let k = 8; k >= 0; k--) {
      c.lineTo(i * w + 3 + ((w - 6) * k) / 8, k % 2 ? 84 : 70);
    }
    c.closePath();
    c.fill();
  }

  const titulo = fuenteTitulo();
  c.textAlign = "center";
  c.fillStyle = "#d9b25f";
  c.font = "600 30px system-ui, sans-serif";
  c.fillText("TEMPLE HILL · 5 DE DICIEMBRE", ANCHO / 2, 160);
  c.fillStyle = "#fff7e6";
  c.font = `700 84px ${titulo}`;
  c.fillText("La Posada Navideña", ANCHO / 2, 260);
  c.font = "500 38px system-ui, sans-serif";
  c.fillText("¡Escanea y manda tus reacciones", ANCHO / 2, 335);
  c.fillText("a la pantalla! 🎉", ANCHO / 2, 385);

  // Tarjeta blanca con el QR.
  const lado = 640;
  const tx = (ANCHO - lado - 80) / 2;
  const ty = 440;
  c.fillStyle = "rgba(0,0,0,0.25)";
  rectRedondo(c, tx + 6, ty + 12, lado + 80, lado + 80, 40);
  c.fill();
  c.fillStyle = "#ffffff";
  rectRedondo(c, tx, ty, lado + 80, lado + 80, 40);
  c.fill();
  c.strokeStyle = "#d9b25f";
  c.lineWidth = 8;
  c.stroke();
  const qr = await QRCode.toCanvas(destino, {
    width: lado,
    margin: 0,
    errorCorrectionLevel: "M",
    color: { dark: "#0f3a21", light: "#ffffff" },
  });
  c.drawImage(qr, tx + 40, ty + 40, lado, lado);

  // Dirección escrita, por si la cámara no lo lee.
  c.fillStyle = "#fff7e6";
  c.font = "600 36px system-ui, sans-serif";
  const texto = destino.replace(/^https?:\/\//, "").replace(/\/$/, "");
  c.fillText(texto, ANCHO / 2, ty + lado + 80 + 90, ANCHO - 80);
  c.fillStyle = "#d9b25f";
  c.font = "500 30px system-ui, sans-serif";
  c.fillText("Frases · Emojis · Banderas", ANCHO / 2, ty + lado + 80 + 145);
}

export function QR() {
  const lienzo = useRef<HTMLCanvasElement>(null);
  const destino = useSyncExternalStore(sinSuscripcion, leerDestino, () => "");
  const [listo, setListo] = useState(false);

  useEffect(() => {
    if (!destino || !lienzo.current) return;
    let vigente = true;
    dibujar(lienzo.current, destino).then(() => vigente && setListo(true));
    return () => {
      vigente = false;
    };
  }, [destino]);

  function descargar() {
    lienzo.current?.toBlob((blob) => {
      if (!blob) return;
      const enlace = document.createElement("a");
      enlace.href = URL.createObjectURL(blob);
      enlace.download = "QR_Posada_Navidena.png";
      enlace.click();
      setTimeout(() => URL.revokeObjectURL(enlace.href), 1000);
    }, "image/png");
  }

  return (
    <main className={estilos.pagina}>
      <canvas ref={lienzo} className={estilos.lienzo} aria-label={`Código QR de ${destino}`} />
      <div className={estilos.acciones}>
        <button className={estilos.boton} onClick={descargar} disabled={!listo}>
          ⬇ Descargar PNG
        </button>
        <a className={estilos.enlace} href={destino} target="_blank" rel="noreferrer">
          {destino}
        </a>
      </div>
    </main>
  );
}
