import { DatabaseSync } from "node:sqlite";
import { readFileSync, readdirSync } from "node:fs";

function applyMigrations(db) {
  const directory = new URL("../../migrations/", import.meta.url);
  const files = readdirSync(directory).filter(file => /^\d{4}_.*\.sql$/.test(file)).sort();
  db.exec("BEGIN IMMEDIATE");
  try {
    const { user_version: current } = db.prepare("PRAGMA user_version").get();
    for (const file of files) {
      const version = Number(file.slice(0, 4));
      if (version <= current) continue;
      db.exec(readFileSync(new URL(file, directory), "utf8"));
      db.exec(`PRAGMA user_version = ${version}`);
    }
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

export function sqlite(filename) {
  const db = new DatabaseSync(filename);
  db.exec("PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL;");
  try {
    applyMigrations(db);
  } catch (error) {
    db.close();
    throw error;
  }

  return {
    prepare(sql) {
      const statement = db.prepare(sql);
      return {
        bind(...values) {
          return {
            first: () => statement.get(...values) ?? null,
            all: () => ({ results: statement.all(...values) }),
            run: () => statement.run(...values),
          };
        },
      };
    },
    batch(statements) {
      db.exec("BEGIN IMMEDIATE");
      try {
        const results = statements.map(statement => statement.run());
        db.exec("COMMIT");
        return results;
      } catch (error) {
        db.exec("ROLLBACK");
        throw error;
      }
    },
    close: () => db.close(),
  };
}
