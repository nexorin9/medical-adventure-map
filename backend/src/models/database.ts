import path from 'path';
import fs from 'fs';
import initSqlJs, { Database } from 'sql.js';
import { config } from '../utils/config';

const DB_PATH = path.resolve(__dirname, '../../', config.DB_PATH);

let db: Database | null = null;

export async function getDb(): Promise<Database> {
  if (db) return db;

  const SQL = await initSqlJs();
  const buffer = fs.readFileSync(DB_PATH);
  db = new SQL.Database(buffer);
  return db;
}

export function closeDb(): void {
  if (db) {
    db.close();
    db = null;
  }
}

export { DB_PATH };