import Database from '@tauri-apps/plugin-sql';
import { emitDbChange } from './dbEvents';

export const RASOI_SQLITE_NAME = 'rasoi-notes.db';
const DB_URL = 'sqlite:rasoi-notes.db';

type SqlValue = string | number | null;
export interface SqliteDb {
  execute: (sql: string, bind?: SqlValue[]) => Promise<{ rowsAffected: number; lastInsertId: number }>;
  select: <T = Record<string, SqlValue>>(sql: string, bind?: SqlValue[]) => Promise<T[]>;
}

type RasoiSqliteGlobal = typeof globalThis & {
  __rasoiDbPromise?: Promise<SqliteDb> | null;
};
const g = globalThis as RasoiSqliteGlobal;
let dbPromise: Promise<SqliteDb> | null = g.__rasoiDbPromise ?? null;

function setDbPromise(value: Promise<SqliteDb> | null): void {
  dbPromise = value;
  g.__rasoiDbPromise = value;
}

function parseJson<T>(value: SqlValue | undefined): T | null {
  if (typeof value !== 'string') return null;
  try { return JSON.parse(value) as T; } catch { return null; }
}

async function initSchema(db: SqliteDb): Promise<void> {
  try { await db.execute('PRAGMA busy_timeout = 8000'); } catch { /* ignore */ }
  try { await db.execute('PRAGMA journal_mode = WAL'); } catch { /* ignore */ }
  try { await db.execute('PRAGMA synchronous = NORMAL'); } catch { /* ignore */ }

  await db.execute(`CREATE TABLE IF NOT EXISTS recipes (
    id TEXT PRIMARY KEY,
    name TEXT,
    cuisine TEXT,
    course TEXT,
    skillLevel TEXT,
    dietaryCategory TEXT,
    favourite INTEGER DEFAULT 0,
    createdAt TEXT,
    updatedAt TEXT,
    data TEXT NOT NULL
  )`);
  try { await db.execute('ALTER TABLE recipes ADD COLUMN dietaryCategory TEXT'); } catch { /* column may already exist */ }
  await db.execute(`CREATE TABLE IF NOT EXISTS cuisines (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    createdAt TEXT,
    updatedAt TEXT,
    data TEXT NOT NULL
  )`);
  await db.execute(`CREATE TABLE IF NOT EXISTS collections (
    id TEXT PRIMARY KEY,
    name TEXT,
    description TEXT,
    createdAt TEXT,
    updatedAt TEXT,
    data TEXT NOT NULL
  )`);
  await db.execute(`CREATE TABLE IF NOT EXISTS meal_plans (
    id TEXT PRIMARY KEY,
    date TEXT,
    createdAt TEXT,
    updatedAt TEXT,
    data TEXT NOT NULL
  )`);
  await db.execute(`CREATE INDEX IF NOT EXISTS idx_recipes_updatedAt ON recipes(updatedAt)`);
  await db.execute(`CREATE INDEX IF NOT EXISTS idx_recipes_favourite ON recipes(favourite)`);
  await db.execute(`CREATE UNIQUE INDEX IF NOT EXISTS idx_cuisines_name ON cuisines(name)`);
  await db.execute(`CREATE INDEX IF NOT EXISTS idx_collections_updatedAt ON collections(updatedAt)`);
  await db.execute(`CREATE INDEX IF NOT EXISTS idx_meal_plans_date ON meal_plans(date)`);
}

async function openDb(): Promise<SqliteDb> {
  const db = (await Database.load(DB_URL)) as unknown as SqliteDb;
  await initSchema(db);
  return db;
}

export function getDb(): Promise<SqliteDb> {
  if (!dbPromise) setDbPromise(openDb().catch((e) => { setDbPromise(null); throw e; }));
  return dbPromise!;
}

export async function allRecords<T>(table: string, orderBy = 'updatedAt DESC'): Promise<T[]> {
  const db = await getDb();
  const rows = await db.select<{ data: SqlValue }>(`SELECT data FROM ${table} ORDER BY ${orderBy}`);
  return rows.map((r) => parseJson<T>(r.data)).filter((r): r is T => r !== null);
}

export async function getRecord<T>(table: string, id: string): Promise<T | null> {
  const db = await getDb();
  const rows = await db.select<{ data: SqlValue }>(`SELECT data FROM ${table} WHERE id = $1 LIMIT 1`, [id]);
  return parseJson<T>(rows[0]?.data);
}

export async function putRecord(table: string, id: string, data: unknown, extra?: Record<string, SqlValue>): Promise<void> {
  const db = await getDb();
  const json = JSON.stringify(data);
  const cols = ['id', 'data', ...Object.keys(extra ?? {})];
  const placeholders = cols.map((_, i) => `$${i + 1}`);
  const values: SqlValue[] = [id, json, ...Object.values(extra ?? {})];
  const updates = cols.filter((c) => c !== 'id').map((c) => `${c}=excluded.${c}`);
  await db.execute(
    `INSERT INTO ${table} (${cols.join(',')}) VALUES (${placeholders.join(',')}) ON CONFLICT(id) DO UPDATE SET ${updates.join(',')}`,
    values,
  );
  emitDbChange();
}

export async function deleteRecord(table: string, id: string): Promise<void> {
  const db = await getDb();
  await db.execute(`DELETE FROM ${table} WHERE id = $1`, [id]);
  emitDbChange();
}
