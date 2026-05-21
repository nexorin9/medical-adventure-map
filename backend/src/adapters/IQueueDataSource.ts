import { Department } from '../models/department';
import { Appointment } from '../models/appointment';
import { QueuePosition } from '../models/queue';

export interface IQueueDataSource {
  getDepartments(): Promise<Department[]>;
  getDepartmentById(id: number): Promise<Department | null>;
  getQueueByDept(deptId: number): Promise<QueuePosition[]>;
  getAppointmentsByPatient(patientId: string): Promise<Appointment[]>;
  getAppointmentsByDept(deptId: number): Promise<Appointment[]>;
  addToQueue(patientId: string, deptId: number, appointmentId: number): Promise<void>;
  removeFromQueue(patientId: string, deptId: number): Promise<void>;
}