import { almacen } from "@/lib/almacen";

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

    const items = await db.despuesDe(Number(after), 200);
    return Response.json(
      { ultimo: items.at(-1)?.id ?? Number(after), items },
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
