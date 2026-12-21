import type { DatabaseSync } from "node:sqlite";

// SQLite cannot extend a CHECK constraint in place. Rebuild only usuarios,
// preserving primary keys so existing sessions still refer to the same users.
export function migrateUserRoles(database: DatabaseSync) {
  const table = database
    .prepare(
      "SELECT sql FROM sqlite_schema WHERE type='table' AND name='usuarios'",
    )
    .get() as { sql: string } | undefined;
  if (!table || table.sql.includes("'Lector de Observatorio'")) return;
  const foreignKeys = database.prepare("PRAGMA foreign_keys").get() as {
    foreign_keys: number;
  };
  database.exec("PRAGMA foreign_keys=OFF");
  try {
    database.exec("BEGIN IMMEDIATE");
    try {
      database.exec(`
        CREATE TABLE usuarios_new_roles (
          id INTEGER PRIMARY KEY,
          username TEXT NOT NULL UNIQUE,
          name TEXT NOT NULL,
          password_hash TEXT NOT NULL,
          role TEXT NOT NULL CHECK(role IN ('Administrador','Editor','Consulta','Observatorio','Lector de Observatorio')),
          active INTEGER NOT NULL DEFAULT 1
        );
        INSERT INTO usuarios_new_roles(id,username,name,password_hash,role,active)
          SELECT id,username,name,password_hash,role,active FROM usuarios;
        DROP TABLE usuarios;
        ALTER TABLE usuarios_new_roles RENAME TO usuarios;
      `);
      if (database.prepare("PRAGMA foreign_key_check").all().length)
        throw new Error(
          "No se pudo actualizar el esquema de roles: referencias no válidas.",
        );
      database.exec("COMMIT");
    } catch (error) {
      database.exec("ROLLBACK");
      throw error;
    }
  } finally {
    if (foreignKeys.foreign_keys) database.exec("PRAGMA foreign_keys=ON");
  }
}

// Only reassign the component. Preserve IDs, links, original goals and texts.
export function migratePiscc(database: DatabaseSync) {
  database.exec("BEGIN IMMEDIATE");
  try {
    database.exec(`
      UPDATE jornadas SET payload=json_set(payload,'$.program','Acción Unificada')
        WHERE upper(trim(json_extract(payload,'$.program')))='PISCC';
      UPDATE impactos_informes SET payload=json_set(payload,'$.component','Acción Unificada')
        WHERE upper(trim(json_extract(payload,'$.component')))='PISCC';
      COMMIT;
    `);
  } catch (error) {
    database.exec("ROLLBACK");
    throw error;
  }
}
