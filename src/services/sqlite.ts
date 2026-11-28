import { isTauri } from '@tauri-apps/api/core';
import {
  allRecords as allRecordsTauri,
  deleteRecord as deleteRecordTauri,
  getDb as getDbTauri,
  getRecord as getRecordTauri,
  putRecord as putRecordTauri,
  type SqliteDb,
} from './sqlite.tauri';

type SqlValue = string | number | null;
export type { SqliteDb };

function assertTauri(): void {
  if (!isTauri()) {
    throw new Error('Rasoi desktop features require the Tauri app runtime.');
  }
}

export async function getDb(): Promise<SqliteDb> {
  assertTauri();
  return getDbTauri();
}

export async function allRecords<T>(table: string, orderBy?: string): Promise<T[]> {
  assertTauri();
  return allRecordsTauri<T>(table, orderBy);
}

export async function getRecord<T>(table: string, id: string): Promise<T | null> {
  assertTauri();
  return getRecordTauri<T>(table, id);
}

export async function putRecord(table: string, id: string, data: unknown, extra?: Record<string, SqlValue>): Promise<void> {
  assertTauri();
  return putRecordTauri(table, id, data, extra);
}

export async function deleteRecord(table: string, id: string): Promise<void> {
  assertTauri();
  return deleteRecordTauri(table, id);
}
