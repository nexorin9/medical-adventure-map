import path from 'path';
import fs from 'fs';
import initSqlJs, { Database } from 'sql.js';
import { config } from '../utils/config';

const DB_PATH = path.resolve(__dirname, '../../', config.DB_PATH);
// Migrations are in the source directory (backend/migrations/), not in dist/
const PROJECT_ROOT = path.resolve(__dirname, '../../../');
const MIGRATIONS_DIR = path.join(PROJECT_ROOT, 'backend', 'migrations');

interface Migration {
  name: string;
  sql: string;
}

async function getDb(): Promise<Database> {
  const SQL = await initSqlJs();
  const buffer = fs.readFileSync(DB_PATH);
  return new SQL.Database(buffer);
}

async function saveDb(db: Database): Promise<void> {
  const data = db.export();
  const buffer = Buffer.from(data);
  fs.writeFileSync(DB_PATH, buffer);
}

function getMigrationFiles(): Migration[] {
  const files = fs.readdirSync(MIGRATIONS_DIR)
    .filter(f => f.endsWith('.sql'))
    .sort();

  return files.map(file => ({
    name: file.replace('.sql', ''),
    sql: fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf-8')
  }));
}

async function ensureMigrationsTable(db: Database): Promise<void> {
  db.run(`
    CREATE TABLE IF NOT EXISTS _migrations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      applied_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);
}

async function getAppliedMigrations(db: Database): Promise<string[]> {
  const result = db.exec("SELECT name FROM _migrations ORDER BY name");
  if (result.length === 0) return [];
  return result[0].values.map(row => row[0] as string);
}

export async function runMigrations(): Promise<void> {
  console.log('Starting database migrations...');
  console.log('DB path:', DB_PATH);
  console.log('Migrations dir:', MIGRATIONS_DIR);

  // Ensure migrations directory exists
  if (!fs.existsSync(MIGRATIONS_DIR)) {
    fs.mkdirSync(MIGRATIONS_DIR, { recursive: true });
    console.log('Created migrations directory');
  }

  const db = await getDb();
  ensureMigrationsTable(db);

  const migrations = getMigrationFiles();
  const applied = await getAppliedMigrations(db);

  console.log(`Found ${migrations.length} migration file(s)`);
  console.log(`Already applied: ${applied.length}`);

  let appliedCount = 0;

  for (const migration of migrations) {
    if (applied.includes(migration.name)) {
      console.log(`  Skipping ${migration.name} (already applied)`);
      continue;
    }

    console.log(`  Applying ${migration.name}...`);

    try {
      db.run('BEGIN TRANSACTION');

      // Split SQL into individual statements and execute
      const statements = migration.sql
        .split(';')
        .map(s => s.trim())
        .filter(s => s.length > 0);

      for (const stmt of statements) {
        db.run(stmt);
      }

      // Record the migration
      db.run('INSERT INTO _migrations (name) VALUES (?)', [migration.name]);

      db.run('COMMIT');
      console.log(`  Applied ${migration.name} successfully`);
      appliedCount++;
    } catch (err) {
      db.run('ROLLBACK');
      console.error(`  Failed to apply ${migration.name}:`, err);
      throw err;
    }
  }

  await saveDb(db);
  db.close();

  if (appliedCount === 0) {
    console.log('No new migrations to apply');
  } else {
    console.log(`Applied ${appliedCount} migration(s) successfully`);
  }
}

// Run if called directly
if (require.main === module) {
  runMigrations()
    .then(() => {
      console.log('Migration complete');
      process.exit(0);
    })
    .catch(err => {
      console.error('Migration failed:', err);
      process.exit(1);
    });
}