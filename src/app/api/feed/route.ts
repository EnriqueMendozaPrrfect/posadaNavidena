import { almacen } from "@/lib/almacen";
import { CATALOGO } from "@/lib/catalogo";

// El overlay de OBS pregunta aquí cada segundo: "¿qué llegó después del id N?".
// Sin `after` solo devuelve el último id, para empezar sin repetir lo viejo.
export async function GET(request: Request) {
  const after = new URL(request.url).searchParams.get("after");
  const sinCache = { "Cache-Control": "no-store" };

  try {
    const db = almacen();
    if (after === null || !/^\d+$/.test(after)) {
      return Response.json(
        { ultimo: await db.ultimoId(), items: [] },
        { headers: sinCache },
      );
    }

    const filas = await db.despuesDe(Number(after), 200);
    const ahora = Date.now();
    // edad en ms: el overlay ignora lo viejo (p. ej. si estuvo oculto en OBS).
    // Se manda también el texto/emoji y el tipo: así un overlay abierto con una
    // versión anterior (que no conoce frases nuevas) igual las puede mostrar.
    const items = filas.map(({ id, item, cantidad, creado_en }) => ({
      id,
      item,
      cantidad,
      edad: Math.max(0, ahora - Date.parse(creado_en)),
      tipo: CATALOGO.get(item)?.tipo,
      contenido: CATALOGO.get(item)?.contenido,
    }));
    return Response.json(
      { ultimo: filas.at(-1)?.id ?? Number(after), items },
      { headers: sinCache },
    );
  } catch (e) {
    console.error("[posada] Error al leer", e);
    return Response.json(
      { error: "No se pudo leer" },
      { status: 503, headers: sinCache },
    );
  }
}
