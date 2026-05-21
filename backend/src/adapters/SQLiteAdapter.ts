import { IQueueDataSource } from './IQueueDataSource';
import { getAllDepartments, getDepartmentById, Department } from '../models/department';
import { getAppointmentsByPatient, getAppointmentsByDept, Appointment } from '../models/appointment';
import { getQueueByDept, addToQueue, removeFromQueue, QueuePosition } from '../models/queue';

export class SQLiteAdapter implements IQueueDataSource {
  async getDepartments(): Promise<Department[]> {
    return getAllDepartments();
  }

  async getDepartmentById(id: number): Promise<Department | null> {
    return getDepartmentById(id);
  }

  async getQueueByDept(deptId: number): Promise<QueuePosition[]> {
    return getQueueByDept(deptId);
  }

  async getAppointmentsByPatient(patientId: string): Promise<Appointment[]> {
    return getAppointmentsByPatient(patientId);
  }

  async getAppointmentsByDept(deptId: number): Promise<Appointment[]> {
    return getAppointmentsByDept(deptId);
  }

  async addToQueue(patientId: string, deptId: number, appointmentId?: number): Promise<void> {
    await addToQueue(patientId, deptId, appointmentId);
  }

  async removeFromQueue(patientId: string, deptId: number): Promise<void> {
    await removeFromQueue(patientId, deptId);
  }
}