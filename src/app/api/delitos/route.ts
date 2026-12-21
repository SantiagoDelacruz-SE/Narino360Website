import { AppError, canViewRestrictedObservatory } from "@/lib/domain";
import { actor, body, errorResponse, identity, sameOrigin } from "@/lib/http";
import { audit, db } from "@/lib/db";
import {
  type CrimeCell,
  type Filters,
  keys,
  mergeCrimeYears,
  summarize,
  validateCells,
} from "@/lib/crimes";

function current() {
  const database = db();
  database.exec(
    "CREATE TABLE IF NOT EXISTS matriz_delitos(id INTEGER PRIMARY KEY CHECK(id=1),revision INTEGER NOT NULL, cells TEXT NOT NULL)",
  );
  return database
    .prepare("SELECT revision,cells FROM matriz_delitos WHERE id=1")
    .get() as { revision: number; cells: string } | undefined;
}
export async function GET(request: Request) {
  try {
    const user = await identity();
    if (!canViewRestrictedObservatory(user.role))
      throw new AppError("Acceso restringido.", 403);
    const params = new URL(request.url).searchParams;
    const filters: Filters = {};
    for (const key of [...keys, "from", "to"] as const)
      filters[key] = params.get(key) ?? "";
    const row = current();
    const cells: CrimeCell[] = row ? JSON.parse(row.cells) : [];
    return Response.json(
      { revision: row?.revision ?? 0, ...summarize(cells, filters) },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (e) {
    return errorResponse(e);
  }
}

export async function PUT(request: Request) {
  try {
    sameOrigin(request);
    const user = await identity();
    if (user.role !== "Administrador")
      throw new AppError(
        "Solo administración puede actualizar la matriz.",
        403,
      );
    const value = await body(request, 8_000_000);
    const incoming = validateCells(value.cells);
    const database = db();
    database.exec("BEGIN IMMEDIATE");
    try {
      const row = current();
      const rev = row?.revision ?? 0;
      if (value.revision !== rev)
        throw new AppError(
          "La matriz cambió desde la revisión. Recarga la página.",
          409,
        );
      const cells = mergeCrimeYears(row ? JSON.parse(row.cells) : [], incoming);
      const stats = summarize(cells);
      database
        .prepare(
          "INSERT INTO matriz_delitos(id,revision,cells) VALUES(1,?,?) ON CONFLICT(id) DO UPDATE SET revision=excluded.revision,cells=excluded.cells",
        )
        .run(rev + 1, JSON.stringify(cells));
      audit(actor(user), user.role, "delitos.actualizados", String(rev + 1));
      database.exec("COMMIT");
      return Response.json({ revision: rev + 1, ...stats });
    } catch (e) {
      database.exec("ROLLBACK");
      throw e;
    }
  } catch (e) {
    return errorResponse(e);
  }
}
