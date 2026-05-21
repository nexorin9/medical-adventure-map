import { IQueueDataSource } from './IQueueDataSource';
import { Department } from '../models/department';
import { Appointment } from '../models/appointment';
import { QueuePosition } from '../models/queue';

// Simulated HIS system - generates random queue fluctuations for testing engine stability
export class HISSimulatorAdapter implements IQueueDataSource {
  private simulateDelay(): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, Math.random() * 100 + 50));
  }

  async getDepartments(): Promise<Department[]> {
    await this.simulateDelay();
    return [
      { id: 1, name: '内科', code: 'MED', floor: '1F', avg_consulation_minutes: 8, created_at: new Date().toISOString() },
      { id: 2, name: '外科', code: 'SUR', floor: '2F', avg_consulation_minutes: 15, created_at: new Date().toISOString() },
      { id: 3, name: '儿科', code: 'PED', floor: '2F', avg_consulation_minutes: 10, created_at: new Date().toISOString() },
      { id: 4, name: '妇科', code: 'GYN', floor: '3F', avg_consulation_minutes: 12, created_at: new Date().toISOString() },
      { id: 5, name: '骨科', code: 'ORT', floor: '4F', avg_consulation_minutes: 18, created_at: new Date().toISOString() },
      { id: 6, name: '眼科', code: 'OPH', floor: '5F', avg_consulation_minutes: 8, created_at: new Date().toISOString() },
      { id: 7, name: '口腔科', code: 'DEN', floor: '3F', avg_consulation_minutes: 12, created_at: new Date().toISOString() },
      { id: 8, name: '皮肤科', code: 'DER', floor: '2F', avg_consulation_minutes: 8, created_at: new Date().toISOString() },
      { id: 9, name: '耳鼻喉科', code: 'ENT', floor: '4F', avg_consulation_minutes: 10, created_at: new Date().toISOString() },
      { id: 10, name: '中医科', code: 'TCM', floor: '5F', avg_consulation_minutes: 15, created_at: new Date().toISOString() },
    ];
  }

  async getDepartmentById(id: number): Promise<Department | null> {
    const depts = await this.getDepartments();
    return depts.find(d => d.id === id) || null;
  }

  async getQueueByDept(deptId: number): Promise<QueuePosition[]> {
    await this.simulateDelay();
    // Simulate random queue size between 0 and 15
    const queueSize = Math.floor(Math.random() * 16);
    const positions: QueuePosition[] = [];
    const now = new Date();

    for (let i = 0; i < queueSize; i++) {
      positions.push({
        id: deptId * 100 + i,
        patient_id: `P${1000 + deptId * 10 + i}`,
        department_id: deptId,
        appointment_id: null,
        position: i + 1,
        status: 'waiting',
        checkin_time: new Date(now.getTime() - (queueSize - i) * 300000).toISOString(),
        checkout_time: null,
        created_at: new Date().toISOString(),
      });
    }
    return positions;
  }

  async getAppointmentsByPatient(patientId: string): Promise<Appointment[]> {
    await this.simulateDelay();
    const now = new Date();
    return [
      {
        id: parseInt(patientId.replace(/\D/g, '')) || 1,
        patient_id: patientId,
        doctor_id: 1,
        department_id: 1,
        appointment_date: now.toISOString().split('T')[0],
        time_slot: '09:00',
        status: 'confirmed',
        created_at: new Date().toISOString(),
      },
    ];
  }

  async getAppointmentsByDept(deptId: number): Promise<Appointment[]> {
    await this.simulateDelay();
    const now = new Date();
    return [
      {
        id: deptId * 10,
        patient_id: 'P1001',
        doctor_id: deptId,
        department_id: deptId,
        appointment_date: now.toISOString().split('T')[0],
        time_slot: '09:00',
        status: 'confirmed',
        created_at: new Date().toISOString(),
      },
    ];
  }

  async addToQueue(patientId: string, deptId: number, appointmentId?: number): Promise<void> {
    await this.simulateDelay();
    // Simulate successful check-in
    console.log(`[HISSimulator] Patient ${patientId} checked in to department ${deptId}`);
  }

  async removeFromQueue(patientId: string, deptId: number): Promise<void> {
    await this.simulateDelay();
    // Simulate successful check-out
    console.log(`[HISSimulator] Patient ${patientId} checked out from department ${deptId}`);
  }
}