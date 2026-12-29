import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { duplicateChecker } from "./pins";
import {
  AppError,
  COUNCIL,
  canViewComponent,
  requireComponentAccess,
  type Role,
  type Activity,
  type ActivityInput,
} from "./domain";
import { migrateUserRoles, migratePiscc } from "./migrations";
import { ensureImpactSchema } from "./impact-schema";
import { ensureFonsetSchema } from "./fonset-schema";
export const dataDir = process.env.DATA_DIR || path.join(process.cwd(), "data");
let connection: DatabaseSync | undefined;
export function db() {
  if (connection) return connection;
  mkdirSync(dataDir, { recursive: true, mode: 0o700 });
  const opened = new DatabaseSync(path.join(dataDir, "observatorio.sqlite"));
  try {
    opened.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;
 CREATE TABLE IF NOT EXISTS usuarios(id INTEGER PRIMARY KEY, username TEXT NOT NULL UNIQUE, name TEXT NOT NULL, password_hash TEXT NOT NULL, role TEXT NOT NULL CHECK(role IN ('Administrador','Editor','Consulta','Observatorio','Lector de Observatorio')), active INTEGER NOT NULL DEFAULT 1);
 CREATE TABLE IF NOT EXISTS registro_invitados(id INTEGER PRIMARY KEY, nombre TEXT NOT NULL, apellido TEXT NOT NULL, entidad TEXT NOT NULL, cargo TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT (datetime('now')));
 CREATE TABLE IF NOT EXISTS sesiones(token_hash TEXT PRIMARY KEY, user_id INTEGER REFERENCES usuarios(id), guest_id INTEGER REFERENCES registro_invitados(id), expires_at INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS registro_accesos_usuarios(id INTEGER PRIMARY KEY, actor TEXT NOT NULL, role TEXT NOT NULL, event TEXT NOT NULL, detail TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL DEFAULT (datetime('now')));
 CREATE TABLE IF NOT EXISTS intentos_login(username TEXT PRIMARY KEY, attempts INTEGER NOT NULL, reset_at INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS jornadas(id INTEGER PRIMARY KEY, payload TEXT NOT NULL, author TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT (datetime('now')), updated_at TEXT NOT NULL DEFAULT (datetime('now')));
 `);
    migrateUserRoles(opened);
    ensureImpactSchema(opened);
    ensureFonsetSchema(opened);
    migratePiscc(opened);
    connection = opened;
    return connection;
  } catch (error) {
    opened.close();
    throw error;
  }
}
export function audit(actor: string, role: string, event: string, detail = "") {
  db()
    .prepare(
      "INSERT INTO registro_accesos_usuarios(actor,role,event,detail) VALUES(?,?,?,?)",
    )
    .run(actor, role, event, detail);
}
export function listActivities(): Activity[] {
  const rows = db()
    .prepare(
      "SELECT * FROM jornadas ORDER BY json_extract(payload,'$.date') DESC, id DESC",
    )
    .all() as {
    id: number;
    payload: string;
    author: string;
    created_at: string;
    updated_at: string;
  }[];
  return rows.map((r) => ({
    ...JSON.parse(r.payload),
    id: r.id,
    author: r.author,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  }));
}
export function visibleActivities(role: Role) {
  return listActivities().filter((row) => canViewComponent(role, row.program));
}

export function requireActivityAccess(role: Role, id: number) {
  const row = db().prepare("SELECT payload FROM jornadas WHERE id=?").get(id);
  if (!row) throw new AppError("Jornada no encontrada.", 404);
  const previous = JSON.parse(String(row.payload)) as ActivityInput;
  requireComponentAccess(role, previous.program);
  return previous;
}

export function saveActivities(
  items: ActivityInput[],
  actor: string,
  role: Role,
  id?: number,
  batch = false,
) {
  const d = db();
  d.exec("BEGIN IMMEDIATE");
  try {
    if (id !== undefined) requireActivityAccess(role, id);
    for (const row of items) requireComponentAccess(role, row.program);
    const sources = new Set<string>();
    for (const { xUrl } of items) {
      if (!xUrl) continue;
      if (
        sources.has(xUrl) ||
        d
          .prepare(
            "SELECT 1 FROM jornadas WHERE id<>? AND json_extract(payload,'$.xUrl')=? LIMIT 1",
          )
          .get(id ?? -1, xUrl)
      )
        throw new AppError("Esta publicación de X ya está registrada.", 409);
      sources.add(xUrl);
    }
    if (items.some((a) => a.recordType === COUNCIL)) {
      const duplicate = duplicateChecker(
        listActivities().filter((a) => a.id !== id && a.recordType === COUNCIL),
      );
      if (items.some((a) => a.recordType === COUNCIL && duplicate(a)))
        throw new AppError(
          "Ya existe un consejo de seguridad con esa fecha y alcance territorial.",
          409,
        );
    }
    if (id === undefined && batch) {
      const duplicate = duplicateChecker(listActivities());
      if (items.some(duplicate))
        throw new AppError(
          "Hay reportes duplicados. Actualiza la lista y revisa el lote.",
          409,
        );
    }
    if (id !== undefined) {
      const result = d
        .prepare(
          "UPDATE jornadas SET payload=?, updated_at=datetime('now') WHERE id=?",
        )
        .run(JSON.stringify(items[0]), id);
      if (!result.changes) throw new Error("Jornada no encontrada.");
    } else
      for (const a of items)
        d.prepare("INSERT INTO jornadas(payload,author) VALUES(?,?)").run(
          JSON.stringify(a),
          actor,
        );
    audit(
      actor,
      role,
      id ? "jornada.editada" : "jornadas.creadas",
      id ? String(id) : String(items.length),
    );
    d.exec("COMMIT");
  } catch (e) {
    d.exec("ROLLBACK");
    throw e;
  }
}
