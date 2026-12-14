import "server-only";
import Database from "better-sqlite3";
import { drizzle, type BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import fs from "node:fs";
import path from "node:path";
import * as schema from "./schema";
import { seedStylists } from "./seed";

type DB = BetterSQLite3Database<typeof schema>;
const g = globalThis as unknown as { __db?: DB };

function connect(): DB {
  const file = path.resolve(process.env.DATABASE_PATH ?? "./data/atelier.db");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const sqlite = new Database(file);
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");
  const db = drizzle(sqlite, { schema });
  migrate(db, { migrationsFolder: path.resolve("./drizzle") });
  seedStylists(db);
  return db;
}

export const db: DB = g.__db ?? (g.__db = connect());
export { schema };
