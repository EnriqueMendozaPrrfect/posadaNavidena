import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Guarda cada envío como una fila corta. El overlay de OBS las va leyendo por
// orden de id. Nadie mantiene una conexión abierta: el público hace un POST
// y se cierra, y el overlay pregunta cada segundo.

export interface Fila {
  id: number;
  item: string;
  cantidad: number;
  creado_en: string;
}

export interface Almacen {
  insertar(filas: { item: string; cantidad: number }[]): Promise<void>;
  ultimoId(): Promise<number>;
  /** Las `limite` filas MÁS RECIENTES con id > `id`, en orden ascendente.
   *  Si hay más pendientes que eso, se saltan las viejas: el overlay solo
   *  muestra lo reciente y así nunca se atrasa aunque llegue mucho. */
  despuesDe(id: number, limite: number): Promise<Fila[]>;
}

const TABLA = "reacciones";

function almacenSupabase(db: SupabaseClient): Almacen {
  return {
    async insertar(filas) {
      const { error } = await db.from(TABLA).insert(filas);
      if (error) throw new Error(error.message);
    },
    async ultimoId() {
      const { data, error } = await db
        .from(TABLA)
        .select("id")
        .order("id", { ascending: false })
        .limit(1);
      if (error) throw new Error(error.message);
      return data?.[0]?.id ?? 0;
    },
    async despuesDe(id, limite) {
      const { data, error } = await db
        .from(TABLA)
        .select("id, item, cantidad, creado_en")
        .gt("id", id)
        .order("id", { ascending: false })
        .limit(limite);
      if (error) throw new Error(error.message);
      return (data ?? []).reverse();
    },
  };
}

// Solo para probar en local sin Supabase (un solo proceso de `next dev`).
function almacenMemoria(): Almacen {
  const g = globalThis as unknown as { __posadaMem?: Fila[] };
  const filas = (g.__posadaMem ??= []);
  return {
    async insertar(nuevas) {
      for (const f of nuevas) {
        filas.push({
          id: (filas.at(-1)?.id ?? 0) + 1,
          creado_en: new Date().toISOString(),
          ...f,
        });
      }
      if (filas.length > 5000) filas.splice(0, filas.length - 5000);
    },
    async ultimoId() {
      return filas.at(-1)?.id ?? 0;
    },
    async despuesDe(id, limite) {
      return filas.filter((f) => f.id > id).slice(-limite);
    },
  };
}

let instancia: Almacen | undefined;

export function almacen(): Almacen {
  if (instancia) return instancia;
  const url = process.env.SUPABASE_URL;
  const llave =
    process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (url && llave) {
    instancia = almacenSupabase(
      createClient(url, llave, { auth: { persistSession: false } }),
    );
  } else if (process.env.VERCEL) {
    // En Vercel cada función es un proceso distinto: la memoria no sirve.
    throw new Error(
      "Faltan SUPABASE_URL y SUPABASE_SECRET_KEY en las variables de entorno.",
    );
  } else {
    console.warn("[posada] Sin Supabase: usando memoria local (solo pruebas).");
    instancia = almacenMemoria();
  }
  return instancia;
}
