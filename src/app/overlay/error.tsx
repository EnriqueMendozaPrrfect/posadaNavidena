"use client";

import { useEffect } from "react";

// Si el overlay falla, en OBS no debe verse ningún mensaje: se queda
// transparente y vuelve a intentar solo cada pocos segundos.
export default function ErrorOverlay({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error("[posada] El overlay falló; reintentando", error);
    const t = setTimeout(retry, 5000);
    return () => clearTimeout(t);
  }, [error, retry]);

  return null;
}
