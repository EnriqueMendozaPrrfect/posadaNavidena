"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CATALOGO, type Item, type Tipo } from "@/lib/catalogo";
import estilos from "./overlay.module.css";

export type Modo = "completo" | "lados";

interface Props {
  /** completo: globos por toda la pantalla. lados: solo en las orillas. */
  modo: Modo;
  /** En modo lados, ancho de cada franja lateral en % de la pantalla. */
  ancho: number;
  /** Multiplica el tamaño de emojis y frases. */
  escala: number;
  /** Genera globos de prueba sin conectarse al servidor. */
  demo: boolean;
}

interface Globo {
  key: number;
  tipo: Tipo;
  contenido: string;
  x: number;
  duracion: number;
  tam: number;
  vaiven: number;
  periodo: number;
  giro: number;
  /** Momento (ms) en que ya debió terminar; por si la animación no avisa. */
  fin: number;
}

const MAX_ACTIVOS = 90; // globos en pantalla al mismo tiempo
const MAX_FRASES = 6; // frases en pantalla al mismo tiempo
const MAX_COLA = 400; // lo que excede se descarta para no atrasarse
const CADA_MS = 150; // cada cuánto se sueltan globos de la cola
const CONSULTA_MS = 1000; // cada cuánto se pregunta al servidor
const LIMITE_CONSULTA_MS = 5000; // una consulta colgada se corta y se reintenta
const MAX_EDAD_MS = 8000; // reacciones más viejas que esto ya no se muestran
// Frases: todas suben a la misma velocidad constante y salen con separación
// por carril, así nunca se enciman entre ellas.
const DURACION_FRASE_S = 9;
const SEPARACION_FRASE_MS = { lados: 2500, completo: 1500 } as const;
const MAX_ESPERA_FRASE_MS = 15000; // una frase que esperó más que esto se descarta

type Lado = "izq" | "der";
interface EnCola {
  item: Item;
  llego: number;
}

const azar = (min: number, max: number) => min + Math.random() * (max - min);

export function Overlay({ modo, ancho, escala, demo }: Props) {
  const [globos, setGlobos] = useState<Globo[]>([]);
  const cola = useRef<EnCola[]>([]);
  // Cuándo salió la última frase de cada carril (lados: izq/der; completo: uno).
  const ultimaFrase = useRef<Record<string, number>>({});
  const activos = useRef({ total: 0, frases: 0 });
  const siguienteKey = useRef(1);
  // OBS pausa las animaciones de una fuente oculta; mientras no se ve, no se
  // guarda nada, para que al volver no salga todo lo acumulado de golpe.
  const visible = useRef(true);

  const encolar = useCallback((item: Item, cantidad: number) => {
    if (!visible.current) return;
    for (let i = 0; i < cantidad; i++) {
      // Las frases siempre entran; los emojis se descartan si hay demasiados.
      if (cola.current.length >= MAX_COLA && item.tipo !== "frase") return;
      cola.current.push({ item, llego: Date.now() });
    }
  }, []);

  const crearGlobo = useCallback(
    (item: Item, lado?: Lado): Globo => {
      const esFrase = item.tipo === "frase";
      let x: number;
      if (modo === "lados") {
        const izquierda = lado ? lado === "izq" : Math.random() < 0.5;
        const dentro = esFrase ? ancho / 2 : azar(2, Math.max(2, ancho - 2));
        x = izquierda ? dentro : 100 - dentro;
      } else {
        x = esFrase ? azar(14, 86) : azar(3, 97);
      }
      const duracion = esFrase ? DURACION_FRASE_S : azar(5, 8);
      return {
        key: siguienteKey.current++,
        tipo: item.tipo,
        contenido: item.contenido,
        x,
        duracion,
        fin: Date.now() + (duracion + 3) * 1000,
        tam: (esFrase ? 3.2 : azar(8, 13)) * escala,
        vaiven: esFrase ? azar(0.4, 1) : azar(1, 3),
        periodo: azar(1.6, 3),
        giro: esFrase ? azar(1, 3) : azar(4, 12),
      };
    },
    [modo, ancho, escala],
  );

  // Al ocultarse o volver a mostrarse la fuente en OBS, se empieza en limpio.
  useEffect(() => {
    const cambiar = (v: boolean) => {
      visible.current = v;
      cola.current = [];
      activos.current = { total: 0, frases: 0 };
      setGlobos([]);
    };
    const porDocumento = () => cambiar(document.visibilityState === "visible");
    const porObsVisible = (e: Event) =>
      cambiar(Boolean((e as CustomEvent<{ visible?: boolean }>).detail?.visible));
    const porObsActivo = (e: Event) =>
      cambiar(Boolean((e as CustomEvent<{ active?: boolean }>).detail?.active));

    visible.current = document.visibilityState === "visible";
    document.addEventListener("visibilitychange", porDocumento);
    window.addEventListener("obsSourceVisibleChanged", porObsVisible);
    window.addEventListener("obsSourceActiveChanged", porObsActivo);
    return () => {
      document.removeEventListener("visibilitychange", porDocumento);
      window.removeEventListener("obsSourceVisibleChanged", porObsVisible);
      window.removeEventListener("obsSourceActiveChanged", porObsActivo);
    };
  }, []);

  // Recibir: consulta corta cada segundo (o globos de prueba en modo demo).
  useEffect(() => {
    if (demo) {
      const todos = [...CATALOGO.values()];
      const frases = todos.filter((i) => i.tipo === "frase");
      const resto = todos.filter((i) => i.tipo !== "frase");
      const t = setInterval(() => {
        const lista = Math.random() < 0.12 ? frases : resto;
        encolar(lista[Math.floor(Math.random() * lista.length)], 1);
      }, 220);
      return () => clearInterval(t);
    }

    let cancelado = false;
    let ultimo: number | null = null;
    let espera = CONSULTA_MS;
    let temporizador: ReturnType<typeof setTimeout>;

    async function consultar() {
      try {
        const url = ultimo === null ? "/api/feed" : `/api/feed?after=${ultimo}`;
        const r = await fetch(url, {
          cache: "no-store",
          signal: AbortSignal.timeout(LIMITE_CONSULTA_MS),
        });
        if (!r.ok) throw new Error(String(r.status));
        const datos: {
          ultimo: number;
          items: {
            item: string;
            cantidad: number;
            edad?: number;
            tipo?: Tipo;
            contenido?: string;
          }[];
        } = await r.json();
        if (typeof datos.ultimo !== "number") throw new Error("respuesta rara");
        if (ultimo !== null && Array.isArray(datos.items)) {
          for (const fila of datos.items) {
            // Solo lo reciente: lo que llegó mientras no se veía se descarta.
            if ((fila.edad ?? 0) > MAX_EDAD_MS) continue;
            // Primero lo que manda el servidor (siempre al día); si no, el catálogo local.
            const item: Item | undefined =
              fila.tipo && fila.contenido
                ? { id: fila.item, tipo: fila.tipo, contenido: fila.contenido }
                : CATALOGO.get(fila.item);
            if (item) encolar(item, fila.cantidad);
          }
        }
        ultimo = datos.ultimo;
        espera = CONSULTA_MS;
      } catch {
        espera = Math.min(espera * 2, 8000); // si falla, espera más y reintenta
      }
      if (!cancelado) temporizador = setTimeout(consultar, espera);
    }

    consultar();
    return () => {
      cancelado = true;
      clearTimeout(temporizador);
    };
  }, [demo, encolar]);

  // Soltar: reparte la cola en el tiempo para que una ráfaga no salga de golpe.
  useEffect(() => {
    const t = setInterval(() => {
      const ahora = Date.now();
      // Frases que ya esperaron demasiado: llegarían tarde, mejor no mostrarlas.
      cola.current = cola.current.filter(
        (e) => e.item.tipo !== "frase" || ahora - e.llego < MAX_ESPERA_FRASE_MS,
      );
      const q = cola.current;
      if (q.length === 0) return;

      // Carril libre para una frase (o null si todos salieron hace poco).
      const carriles: string[] = modo === "lados" ? ["izq", "der"] : ["centro"];
      const separacion = SEPARACION_FRASE_MS[modo];
      const carrilLibre = () => {
        if (activos.current.frases >= MAX_FRASES) return null;
        const libres = carriles.filter(
          (c) => ahora - (ultimaFrase.current[c] ?? 0) >= separacion,
        );
        if (libres.length === 0) return null;
        // El que lleva más tiempo sin frase.
        return libres.reduce((a, b) =>
          (ultimaFrase.current[a] ?? 0) <= (ultimaFrase.current[b] ?? 0) ? a : b,
        );
      };

      const lote = Math.max(1, Math.ceil(q.length / 12));
      const nuevos: Globo[] = [];
      for (let i = 0; i < lote && activos.current.total < MAX_ACTIVOS; i++) {
        const carril = carrilLibre();
        const idx = q.findIndex((e) => e.item.tipo !== "frase" || carril !== null);
        if (idx === -1) break;
        const [{ item }] = q.splice(idx, 1);
        activos.current.total++;
        if (item.tipo === "frase" && carril) {
          activos.current.frases++;
          ultimaFrase.current[carril] = ahora;
          nuevos.push(crearGlobo(item, carril === "centro" ? undefined : (carril as Lado)));
        } else {
          nuevos.push(crearGlobo(item));
        }
      }
      if (nuevos.length) setGlobos((g) => [...g, ...nuevos]);
    }, CADA_MS);
    return () => clearInterval(t);
  }, [crearGlobo, modo]);

  const quitar = useCallback((globo: Globo) => {
    activos.current.total = Math.max(0, activos.current.total - 1);
    if (globo.tipo === "frase") {
      activos.current.frases = Math.max(0, activos.current.frases - 1);
    }
    setGlobos((g) => g.filter((x) => x.key !== globo.key));
  }, []);

  // Seguro: si algún globo no avisó que terminó, se quita igual y se recuentan
  // los activos, para que el overlay nunca se quede lleno y deje de mostrar.
  useEffect(() => {
    const t = setInterval(() => {
      const ahora = Date.now();
      setGlobos((g) => {
        if (!g.some((x) => x.fin < ahora)) return g;
        const vivos = g.filter((x) => x.fin >= ahora);
        activos.current = {
          total: vivos.length,
          frases: vivos.filter((x) => x.tipo === "frase").length,
        };
        return vivos;
      });
    }, 3000);
    return () => clearInterval(t);
  }, []);

  const anchoFrase =
    modo === "lados" ? `${ancho * 0.84}vw` : `${Math.min(34, 40 * escala)}vw`;

  return (
    <div className={estilos.escena} aria-hidden>
      {globos.map((g) => (
        <div
          key={g.key}
          className={`${estilos.globo} ${g.tipo === "frase" ? estilos.globoFrase : ""}`}
          style={
            {
              left: `${g.x}%`,
              "--duracion": `${g.duracion}s`,
              "--vaiven": `${g.vaiven}vw`,
              "--periodo": `${g.periodo}s`,
              "--giro": `${g.giro}deg`,
              "--tam": `${g.tam}vh`,
              "--ancho-frase": anchoFrase,
            } as React.CSSProperties
          }
          onAnimationEnd={(e) => {
            if (e.target === e.currentTarget) quitar(g);
          }}
        >
          <div className={estilos.vaiven}>
            <div
              className={g.tipo === "frase" ? estilos.frase : estilos.emoji}
            >
              {g.contenido}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
