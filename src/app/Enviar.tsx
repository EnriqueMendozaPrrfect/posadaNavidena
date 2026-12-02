"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  BANDERAS_AMERICA,
  BANDERAS_BAHIA,
  FRASES,
  MAX_ITEMS_POR_ENVIO,
  MAX_POR_ITEM,
  REACCIONES,
  type Item,
} from "@/lib/catalogo";
import {
  IDIOMA_BASE,
  IDIOMAS,
  TEXTOS,
  esIdioma,
  type Idioma,
} from "@/lib/idiomas";
import estilos from "./enviar.module.css";

// Los toques se juntan y se mandan en un solo POST corto, así 1,500 personas
// no saturan el servidor: nadie se queda conectado.
const AGRUPAR_MS = 700; // espera tras el último toque antes de enviar
const ENTRE_ENVIOS_MS = 3000; // un envío cada 3 s por celular (anti-spam)
const BLOQUEO_FRASE_S = 3; // una frase cada 3 segundos

type Estado = "listo" | "enviado" | "error";

interface Flotante {
  key: number;
  contenido: string;
  x: number;
  y: number;
  deriva: number;
}

const GRUPOS_BANDERAS = [
  ["banderasAmerica", BANDERAS_AMERICA],
  ["banderasBahia", BANDERAS_BAHIA],
] as const;

// Idioma elegido: se guarda en el celular. La primera vez se toma del
// idioma del teléfono, y si no lo tenemos, español.
const LLAVE_IDIOMA = "posada-idioma";
const avisos = new Set<() => void>();

function leerIdioma(): Idioma {
  const guardado = localStorage.getItem(LLAVE_IDIOMA);
  if (esIdioma(guardado)) return guardado;
  for (const l of navigator.languages ?? [navigator.language]) {
    const base = l.toLowerCase().split("-")[0];
    if (base === "fil") return "tl";
    if (esIdioma(base)) return base;
  }
  return IDIOMA_BASE;
}

function guardarIdioma(idioma: Idioma) {
  localStorage.setItem(LLAVE_IDIOMA, idioma);
  avisos.forEach((avisar) => avisar());
}

function suscribirIdioma(avisar: () => void) {
  avisos.add(avisar);
  window.addEventListener("storage", avisar);
  return () => {
    avisos.delete(avisar);
    window.removeEventListener("storage", avisar);
  };
}

/** Nombre del país en el idioma elegido (lo traduce el navegador). */
function nombresDePaises(idioma: Idioma) {
  if (idioma === IDIOMA_BASE) return null;
  try {
    return new Intl.DisplayNames([idioma], { type: "region" });
  } catch {
    return null;
  }
}

// Iconos de línea (heredan el color del texto).
const svg = {
  width: 24,
  height: 24,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const;

function IconoEmojis() {
  return (
    <svg {...svg}>
      <circle cx="12" cy="12" r="9" />
      <path d="M8 14s1.5 2 4 2 4-2 4-2" />
      <path d="M9 9h.01M15 9h.01" />
    </svg>
  );
}

function IconoBanderas() {
  return (
    <svg {...svg}>
      <path d="M5 21V4" />
      <path d="M5 4h11l-2 4 2 4H5" />
    </svg>
  );
}

function IconoFrases() {
  return (
    <svg {...svg}>
      <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" />
    </svg>
  );
}

function IconoIdioma() {
  return (
    <svg {...svg} width={20} height={20}>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18" />
      <path d="M12 3a14 14 0 0 1 0 18a14 14 0 0 1 0-18z" />
    </svg>
  );
}

const SECCIONES = [
  { id: "emojis", Icono: IconoEmojis },
  { id: "banderas", Icono: IconoBanderas },
  { id: "frases", Icono: IconoFrases },
] as const;

const PAPEL = ["#e8417a", "#f7b500", "#1fb5a8", "#f26b1d", "#8e44ad", "#2e9e4f"];

/** Cola de envíos fuera de React: junta toques y los manda en lotes. */
function crearCola(alTerminar: (ok: boolean) => void) {
  const pendientes = new Map<string, number>();
  let temporizador: ReturnType<typeof setTimeout> | undefined;
  let ultimoEnvio = 0;
  let enVuelo = false;

  function programar() {
    clearTimeout(temporizador);
    let total = 0;
    for (const n of pendientes.values()) total += n;
    const espera = total >= 10 ? 0 : AGRUPAR_MS;
    const faltante = ENTRE_ENVIOS_MS - (Date.now() - ultimoEnvio);
    temporizador = setTimeout(enviar, Math.max(espera, faltante));
  }

  async function enviar() {
    if (enVuelo) return programar();
    const lote = [...pendientes].slice(0, MAX_ITEMS_POR_ENVIO);
    if (lote.length === 0) return;
    for (const [id] of lote) pendientes.delete(id);

    enVuelo = true;
    ultimoEnvio = Date.now();
    try {
      const r = await fetch("/api/enviar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: lote.map(([id, n]) => ({ id, n })) }),
        keepalive: true,
      });
      alTerminar(r.ok);
    } catch {
      alTerminar(false);
    } finally {
      enVuelo = false;
      if (pendientes.size > 0) programar();
    }
  }

  return {
    agregar(id: string) {
      const actual = pendientes.get(id) ?? 0;
      if (actual >= MAX_POR_ITEM) return;
      pendientes.set(id, actual + 1);
      programar();
    },
    cancelar() {
      clearTimeout(temporizador);
    },
  };
}

export function Enviar() {
  const cola = useRef<ReturnType<typeof crearCola>>(null);
  const siguienteKey = useRef(1);

  const [estado, setEstado] = useState<Estado>("listo");
  const [flotantes, setFlotantes] = useState<Flotante[]>([]);
  const [segundosFrase, setSegundosFrase] = useState(0);
  const [seccion, setSeccion] = useState(0);
  const [menuIdioma, setMenuIdioma] = useState(false);
  const carrusel = useRef<HTMLDivElement>(null);

  function irA(i: number) {
    const c = carrusel.current;
    if (c) c.scrollTo({ left: i * c.clientWidth, behavior: "smooth" });
  }

  const acomodar = useRef<ReturnType<typeof setTimeout>>(undefined);

  function alDeslizar() {
    const c = carrusel.current;
    if (!c) return;
    const i = Math.round(c.scrollLeft / c.clientWidth);
    if (i !== seccion) setSeccion(i);
    // Si el deslizamiento se queda a medias, se acomoda en la sección más cercana.
    clearTimeout(acomodar.current);
    acomodar.current = setTimeout(() => {
      if (Math.abs(c.scrollLeft - i * c.clientWidth) > 2) irA(i);
    }, 150);
  }

  const idioma = useSyncExternalStore(
    suscribirIdioma,
    leerIdioma,
    () => IDIOMA_BASE,
  );
  const t = TEXTOS[idioma];
  const paises = useMemo(() => nombresDePaises(idioma), [idioma]);

  useEffect(() => {
    document.documentElement.lang = idioma;
  }, [idioma]);

  useEffect(() => {
    const c = crearCola((ok) => setEstado(ok ? "enviado" : "error"));
    cola.current = c;
    return () => c.cancelar();
  }, []);

  // Cuenta regresiva del bloqueo de frases.
  useEffect(() => {
    if (segundosFrase <= 0) return;
    const t = setTimeout(() => setSegundosFrase((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [segundosFrase]);

  // El mensaje "¡Enviado!" o el de error se borra solo.
  useEffect(() => {
    if (estado === "listo") return;
    const t = setTimeout(() => setEstado("listo"), 2500);
    return () => clearTimeout(t);
  }, [estado]);

  function tocar(item: Item, e: React.MouseEvent<HTMLButtonElement>) {
    if (item.tipo === "frase") {
      if (segundosFrase > 0) return;
      setSegundosFrase(BLOQUEO_FRASE_S);
    }

    // Globito local para que se sienta que sí salió.
    const key = siguienteKey.current++;
    const r = e.currentTarget.getBoundingClientRect();
    const f: Flotante = {
      key,
      contenido: item.tipo === "frase" ? "💬" : item.contenido,
      x: r.left + r.width / 2,
      y: r.top + r.height / 2,
      deriva: ((key * 37) % 61) - 30, // se ladea distinto cada vez
    };
    setFlotantes((fs) => [...fs.slice(-20), f]);

    cola.current?.agregar(item.id);
  }

  return (
    <main className={estilos.pagina}>
      <div className={estilos.papel} aria-hidden>
        {Array.from({ length: 12 }, (_, i) => (
          <span key={i} style={{ background: PAPEL[i % PAPEL.length] }} />
        ))}
      </div>

      <header className={estilos.encabezado}>
        <p className={estilos.lugar}>{t.lugar}</p>
        <h1 className={estilos.titulo}>La Posada Navideña</h1>
        <p className={estilos.subtitulo}>{t.subtitulo}</p>

        <div className={estilos.selectorIdioma}>
          <button
            className={estilos.botonIdioma}
            aria-label="Idioma / Language"
            aria-haspopup="menu"
            aria-expanded={menuIdioma}
            onClick={() => setMenuIdioma((v) => !v)}
          >
            <IconoIdioma />
            <span>{idioma.toUpperCase()}</span>
          </button>
          {menuIdioma && (
            <>
              <button
                className={estilos.fondoMenu}
                aria-label="Cerrar"
                onClick={() => setMenuIdioma(false)}
              />
              <ul className={estilos.menuIdioma} role="menu">
                {IDIOMAS.map((i) => (
                  <li key={i.codigo}>
                    <button
                      role="menuitemradio"
                      lang={i.codigo}
                      aria-checked={i.codigo === idioma}
                      className={estilos.opcionIdioma}
                      onClick={() => {
                        guardarIdioma(i.codigo);
                        setMenuIdioma(false);
                      }}
                    >
                      {i.nombre}
                      {i.codigo === idioma && <span aria-hidden>✓</span>}
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </header>

      <p className={estilos.pista}>
        ← {t.deslizar} →
      </p>

      {/* Deslizar de lado cambia de sección (scroll horizontal con "snap"). */}
      <div className={estilos.carrusel} ref={carrusel} onScroll={alDeslizar}>
        <section className={estilos.panel} aria-label={t.emojis}>
          <div className={estilos.reacciones}>
            {REACCIONES.map((r) => (
              <button
                key={r.id}
                className={estilos.reaccion}
                onClick={(e) => tocar(r, e)}
                aria-label={r.id.slice(2)}
              >
                {r.contenido}
              </button>
            ))}
          </div>
        </section>

        <section className={estilos.panel} aria-label={t.banderas}>
          {GRUPOS_BANDERAS.map(([titulo, banderas]) => (
            <div key={titulo}>
              <h3 className={estilos.h3}>{t[titulo]}</h3>
              <div className={estilos.banderas}>
                {banderas.map((b) => (
                  <button
                    key={b.id}
                    className={estilos.bandera}
                    onClick={(e) => tocar(b, e)}
                  >
                    <span className={estilos.banderaEmoji}>{b.contenido}</span>
                    <span className={estilos.banderaNombre}>
                      {paises?.of(b.id.slice(2)) ?? b.nombre}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </section>

        <section className={estilos.panel} aria-label={t.frases}>
          {segundosFrase > 0 && (
            <p className={estilos.espera}>{t.esperar(segundosFrase)}</p>
          )}
          <div className={estilos.frases}>
            {FRASES[idioma].map((f) => (
              <button
                key={f.id}
                className={estilos.frase}
                disabled={segundosFrase > 0}
                onClick={(e) => tocar(f, e)}
              >
                {f.contenido}
              </button>
            ))}
          </div>
        </section>
      </div>

      <nav className={estilos.barra} aria-label={t.secciones}>
        <span
          className={estilos.indicador}
          style={{ transform: `translateX(${seccion * 100}%)` }}
          aria-hidden
        />
        {SECCIONES.map(({ id, Icono }, i) => (
          <button
            key={id}
            className={estilos.botonBarra}
            aria-current={seccion === i ? "page" : undefined}
            onClick={() => irA(i)}
          >
            <Icono />
            <span>{t[id]}</span>
          </button>
        ))}
      </nav>

      <div className={estilos.estado} role="status" data-estado={estado}>
        {estado === "enviado" && t.enviado}
        {estado === "error" && t.error}
        {estado === "listo" && t.listo}
      </div>

      {flotantes.map((f) => (
        <span
          key={f.key}
          className={estilos.flotante}
          style={
            {
              left: f.x,
              top: f.y,
              "--deriva": `${f.deriva}px`,
            } as React.CSSProperties
          }
          onAnimationEnd={() =>
            setFlotantes((fs) => fs.filter((x) => x.key !== f.key))
          }
        >
          {f.contenido}
        </span>
      ))}
    </main>
  );
}
