import { almacen } from "@/lib/almacen";
import { CATALOGO, MAX_ITEMS_POR_ENVIO, MAX_POR_ITEM } from "@/lib/catalogo";

// El público manda aquí sus reacciones: una petición corta que se cierra
// en cuanto se guarda. Solo se aceptan ids del catálogo.
export async function POST(request: Request) {
  let cuerpo: unknown;
  try {
    cuerpo = await request.json();
  } catch {
    return Response.json({ error: "JSON inválido" }, { status: 400 });
  }

  const items = (cuerpo as { items?: unknown })?.items;
  if (!Array.isArray(items) || items.length === 0) {
    return Response.json({ error: "Sin elementos" }, { status: 400 });
  }

  const filas: { item: string; cantidad: number }[] = [];
  for (const entrada of items.slice(0, MAX_ITEMS_POR_ENVIO)) {
    const { id, n } = (entrada ?? {}) as { id?: unknown; n?: unknown };
    const item = typeof id === "string" ? CATALOGO.get(id) : undefined;
    if (!item) continue;
    const cantidad =
      item.tipo === "frase"
        ? 1
        : Math.min(MAX_POR_ITEM, Math.max(1, Math.floor(Number(n) || 1)));
    filas.push({ item: item.id, cantidad });
  }

  if (filas.length === 0) {
    return Response.json({ error: "Elementos desconocidos" }, { status: 400 });
  }

  try {
    await almacen().insertar(filas);
  } catch (e) {
    console.error("[posada] Error al guardar", e);
    return Response.json({ error: "No se pudo guardar" }, { status: 503 });
  }

  return Response.json(
    { ok: true },
    { headers: { "Cache-Control": "no-store" } },
  );
}
