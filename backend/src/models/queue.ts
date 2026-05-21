import { getDb } from './database';

export interface QueuePosition {
  id: number;
  patient_id: string;
  department_id: number;
  appointment_id: number | null;
  position: number;
  status: string;
  checkin_time: string;
  checkout_time: string | null;
  created_at: string;
}

export async function getQueueByDept(deptId: number): Promise<QueuePosition[]> {
  const db = await getDb();
  const stmt = db.prepare('SELECT * FROM queue_positions WHERE department_id = ? AND status = ? ORDER BY position ASC');
  stmt.bind([deptId, 'waiting']);
  const results: QueuePosition[] = [];
  while (stmt.step()) {
    results.push(stmt.getAsObject() as unknown as QueuePosition);
  }
  stmt.free();
  return results;
}

export async function addToQueue(patientId: string, deptId: number, appointmentId?: number): Promise<number> {
  const db = await getDb();

  // Get max position in queue for this department
  const posResult = db.exec(`SELECT COALESCE(MAX(position), 0) + 1 as next_pos FROM queue_positions WHERE department_id = ${deptId} AND status = 'waiting'`);
  const nextPos = posResult.length > 0 ? posResult[0].values[0][0] as number : 1;

  db.run(
    'INSERT INTO queue_positions (patient_id, department_id, appointment_id, position, status) VALUES (?, ?, ?, ?, ?)',
    [patientId, deptId, appointmentId || null, nextPos, 'waiting']
  );

  // Get the id of the inserted row
  const idResult = db.exec('SELECT last_insert_rowid()');
  return idResult[0].values[0][0] as number;
}

export async function removeFromQueue(patientId: string, deptId: number): Promise<boolean> {
  const db = await getDb();
  db.run(
    'UPDATE queue_positions SET status = ?, checkout_time = CURRENT_TIMESTAMP WHERE patient_id = ? AND department_id = ? AND status = ?',
    ['completed', patientId, deptId, 'waiting']
  );
  // Reorder positions after removal
  const queue = await getQueueByDept(deptId);
  for (let i = 0; i < queue.length; i++) {
    db.run('UPDATE queue_positions SET position = ? WHERE id = ?', [i + 1, queue[i].id]);
  }
  return true;
}

export async function updateQueuePosition(patientId: string, deptId: number, newPosition: number): Promise<boolean> {
  const db = await getDb();
  db.run(
    'UPDATE queue_positions SET position = ? WHERE patient_id = ? AND department_id = ? AND status = ?',
    [newPosition, patientId, deptId, 'waiting']
  );
  return true;
}