import { getDb } from './database';

export interface Department {
  id: number;
  name: string;
  code: string;
  floor: string | null;
  avg_consulation_minutes: number;
  created_at: string;
}

export async function getAllDepartments(): Promise<Department[]> {
  const db = await getDb();
  const result = db.exec('SELECT * FROM departments ORDER BY name');
  if (result.length === 0) return [];

  const columns = result[0].columns;
  return result[0].values.map((row: any[]) => {
    const obj: Record<string, any> = {};
    columns.forEach((col: string, i: number) => obj[col] = row[i]);
    return obj as Department;
  });
}

export async function getDepartmentById(id: number): Promise<Department | null> {
  const db = await getDb();
  const stmt = db.prepare('SELECT * FROM departments WHERE id = ?');
  stmt.bind([id]);
  if (stmt.step()) {
    const row = stmt.getAsObject();
    stmt.free();
    return row as unknown as Department;
  }
  stmt.free();
  return null;
}