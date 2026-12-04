"use client";

import { useEffect, useSyncExternalStore } from "react";

const nada = () => () => {};

// Último recurso si falla hasta el layout. Reemplaza el mensaje en inglés de
// Next.js: en el overlay de OBS no se muestra nada (fondo transparente) y en
// la página del público, un aviso corto. En ambos casos reintenta solo.
export default function GlobalError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  // En el servidor se asume overlay: mejor transparente que un aviso en OBS.
  const esOverlay = useSyncExternalStore(
    nada,
    () => window.location.pathname.startsWith("/overlay"),
    () => true,
  );

  useEffect(() => {
    console.error("[posada] Error general; reintentando", error);
    const t = setTimeout(retry, 5000);
    return () => clearTimeout(t);
  }, [error, retry]);

  return (
    <html lang="es">
      <body style={{ margin: 0, background: "transparent" }}>
        {!esOverlay && (
          <main
            style={{
              minHeight: "100dvh",
              display: "grid",
              placeItems: "center",
              padding: 24,
              background: "#0f3a21",
              color: "#fff7e6",
              fontFamily: "system-ui, sans-serif",
              textAlign: "center",
            }}
          >
            <p>Un momento… estamos reconectando 🎄</p>
          </main>
        )}
      </body>
    </html>
  );
}
