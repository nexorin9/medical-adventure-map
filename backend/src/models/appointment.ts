import { getDb } from './database';

export interface Appointment {
  id: number;
  patient_id: string;
  doctor_id: number;
  department_id: number;
  appointment_date: string;
  time_slot: string;
  status: string;
  created_at: string;
}

export async function getAppointmentsByPatient(patientId: string): Promise<Appointment[]> {
  const db = await getDb();
  const stmt = db.prepare('SELECT * FROM appointments WHERE patient_id = ? ORDER BY appointment_date DESC, time_slot DESC');
  stmt.bind([patientId]);
  const results: Appointment[] = [];
  while (stmt.step()) {
    results.push(stmt.getAsObject() as unknown as Appointment);
  }
  stmt.free();
  return results;
}

export async function getAppointmentsByDept(deptId: number): Promise<Appointment[]> {
  const db = await getDb();
  const stmt = db.prepare('SELECT * FROM appointments WHERE department_id = ? ORDER BY appointment_date DESC, time_slot DESC');
  stmt.bind([deptId]);
  const results: Appointment[] = [];
  while (stmt.step()) {
    results.push(stmt.getAsObject() as unknown as Appointment);
  }
  stmt.free();
  return results;
}

export async function getAppointmentsByDate(date: string): Promise<Appointment[]> {
  const db = await getDb();
  const stmt = db.prepare('SELECT * FROM appointments WHERE appointment_date = ? ORDER BY time_slot DESC');
  stmt.bind([date]);
  const results: Appointment[] = [];
  while (stmt.step()) {
    results.push(stmt.getAsObject() as unknown as Appointment);
  }
  stmt.free();
  return results;
}