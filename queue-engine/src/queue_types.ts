/**
 * 排队算法引擎 - 类型定义
 * 就医冒险地图项目
 */

export interface Appointment {
  id: string;
  patientId: string;
  deptId: string;
  doctorId: string;
  appointmentDate: string; // YYYY-MM-DD
  appointmentTime: string; // HH:mm
  status: 'pending' | 'checked_in' | 'completed' | 'cancelled';
}

export interface QueuePosition {
  id: string;
  patientId: string;
  deptId: string;
  appointmentId: string;
  position: number; // 从1开始
  checkinTime: string; // ISO timestamp
  status: 'waiting' | 'called' | 'completed';
}

export interface Department {
  id: string;
  name: string;
  avgConsultMinutes: number; // 该科室平均问诊时长（分钟）
  location: string; // 楼层/区域
}

export interface WaitEstimate {
  deptId: string;
  currentQueueLength: number;
  estimatedWaitMinutes: number;
  yourPosition: number | null;
  patientsAhead: number | null;
}

export interface QueueSnapshot {
  deptId: string;
  totalWaiting: number;
  positions: QueuePosition[];
  lastUpdated: string;
}