/**
 * 排队引擎单元测试
 * 就医冒险地图项目
 */

import { QueueEngine } from '../src/queue_engine';
import { QueuePosition } from '../src/queue_types';

describe('QueueEngine', () => {
  let engine: QueueEngine;
  const DEPT_ID = 'dept_001';
  const AVG_MINUTES = 8;

  beforeEach(() => {
    engine = new QueueEngine(AVG_MINUTES);
  });

  /**
   * 测试 calculateWaitTime：10人排队，平均8分钟/患者，预计等待80分钟
   */
  describe('calculateWaitTime', () => {
    it('should calculate 80 minutes wait for 10 patients with 8 min avg', () => {
      // 创建10个排队的患者
      const queue: QueuePosition[] = [];
      for (let i = 1; i <= 10; i++) {
        queue.push({
          id: `q_${i}`,
          patientId: `patient_${i}`,
          deptId: DEPT_ID,
          appointmentId: `apt_${i}`,
          position: i,
          checkinTime: new Date().toISOString(),
          status: 'waiting'
        });
      }

      const waitTime = engine.calculateWaitTime(queue, DEPT_ID);
      expect(waitTime).toBe(80); // 10 * 8 = 80 minutes
    });

    it('should return 0 for empty queue', () => {
      const queue: QueuePosition[] = [];
      const waitTime = engine.calculateWaitTime(queue, DEPT_ID);
      expect(waitTime).toBe(0);
    });

    it('should return 0 for queue with only non-waiting patients', () => {
      const queue: QueuePosition[] = [
        {
          id: 'q_1',
          patientId: 'patient_1',
          deptId: DEPT_ID,
          appointmentId: 'apt_1',
          position: 1,
          checkinTime: new Date().toISOString(),
          status: 'completed' // 已完成，不计入等待
        }
      ];
      const waitTime = engine.calculateWaitTime(queue, DEPT_ID);
      expect(waitTime).toBe(0);
    });

    it('should use custom avgMinutesPerPatient when provided', () => {
      const queue: QueuePosition[] = [
        {
          id: 'q_1',
          patientId: 'patient_1',
          deptId: DEPT_ID,
          appointmentId: 'apt_1',
          position: 1,
          checkinTime: new Date().toISOString(),
          status: 'waiting'
        }
      ];
      const waitTime = engine.calculateWaitTime(queue, DEPT_ID, 15); // 15 min avg
      expect(waitTime).toBe(15);
    });
  });

  /**
   * 测试 getPosition：新签到患者排在队尾
   */
  describe('getPosition - new patient at end of queue', () => {
    it('should place newly checked-in patient at end of queue', () => {
      // 初始队列有3个患者
      const queue: QueuePosition[] = [
        {
          id: 'q_1',
          patientId: 'patient_1',
          deptId: DEPT_ID,
          appointmentId: 'apt_1',
          position: 1,
          checkinTime: new Date().toISOString(),
          status: 'waiting'
        },
        {
          id: 'q_2',
          patientId: 'patient_2',
          deptId: DEPT_ID,
          appointmentId: 'apt_2',
          position: 2,
          checkinTime: new Date().toISOString(),
          status: 'waiting'
        },
        {
          id: 'q_3',
          patientId: 'patient_3',
          deptId: DEPT_ID,
          appointmentId: 'apt_3',
          position: 3,
          checkinTime: new Date().toISOString(),
          status: 'waiting'
        }
      ];

      // 新患者签到
      const newPatient = engine.enqueue(queue, 'patient_4', DEPT_ID, 'apt_4');

      expect(newPatient.position).toBe(4); // 新患者排在第4位（队尾）

      // 验证所有患者位置
      expect(engine.getPosition(queue, 'patient_1', DEPT_ID)).toBe(1);
      expect(engine.getPosition(queue, 'patient_2', DEPT_ID)).toBe(2);
      expect(engine.getPosition(queue, 'patient_3', DEPT_ID)).toBe(3);
      expect(engine.getPosition(queue, 'patient_4', DEPT_ID)).toBe(4);
    });

    it('should return null for non-existent patient', () => {
      const queue: QueuePosition[] = [];
      expect(engine.getPosition(queue, 'nonexistent', DEPT_ID)).toBeNull();
    });
  });

  /**
   * 测试 getPosition：签退后，后续患者位置前移
   */
  describe('getPosition - after checkout, subsequent patients move forward', () => {
    it('should shift positions after a patient checks out', () => {
      // 初始队列有5个患者
      const queue: QueuePosition[] = [];
      for (let i = 1; i <= 5; i++) {
        queue.push({
          id: `q_${i}`,
          patientId: `patient_${i}`,
          deptId: DEPT_ID,
          appointmentId: `apt_${i}`,
          position: i,
          checkinTime: new Date().toISOString(),
          status: 'waiting'
        });
      }

      // patient_2 签退
      const removed = engine.dequeue(queue, 'patient_2', DEPT_ID);

      expect(removed).not.toBeNull();
      expect(removed?.patientId).toBe('patient_2');
      expect(removed?.status).toBe('completed');

      // 验证位置重排：patient_3 从3前移到2，patient_4 从4前移到3...
      expect(engine.getPosition(queue, 'patient_1', DEPT_ID)).toBe(1);
      expect(engine.getPosition(queue, 'patient_3', DEPT_ID)).toBe(2); // 前移
      expect(engine.getPosition(queue, 'patient_4', DEPT_ID)).toBe(3); // 前移
      expect(engine.getPosition(queue, 'patient_5', DEPT_ID)).toBe(4); // 前移

      // patient_2 不在等待队列中
      expect(engine.getPosition(queue, 'patient_2', DEPT_ID)).toBeNull();
    });

    it('should correctly handle checkout from middle of queue', () => {
      // 初始队列：patient_1(1), patient_2(2), patient_3(3), patient_4(4)
      const queue: QueuePosition[] = [
        { id: 'q_1', patientId: 'patient_1', deptId: DEPT_ID, appointmentId: 'apt_1', position: 1, checkinTime: new Date().toISOString(), status: 'waiting' },
        { id: 'q_2', patientId: 'patient_2', deptId: DEPT_ID, appointmentId: 'apt_2', position: 2, checkinTime: new Date().toISOString(), status: 'waiting' },
        { id: 'q_3', patientId: 'patient_3', deptId: DEPT_ID, appointmentId: 'apt_3', position: 3, checkinTime: new Date().toISOString(), status: 'waiting' },
        { id: 'q_4', patientId: 'patient_4', deptId: DEPT_ID, appointmentId: 'apt_4', position: 4, checkinTime: new Date().toISOString(), status: 'waiting' }
      ];

      // patient_3 签退（队列中间）
      engine.dequeue(queue, 'patient_3', DEPT_ID);

      // 验证：patient_1 仍在位置1，patient_2 仍在位置2
      // patient_4 从4前移到3
      expect(engine.getPosition(queue, 'patient_1', DEPT_ID)).toBe(1);
      expect(engine.getPosition(queue, 'patient_2', DEPT_ID)).toBe(2);
      expect(engine.getPosition(queue, 'patient_4', DEPT_ID)).toBe(3);
    });

    it('should return null when trying to checkout non-existent patient', () => {
      const queue: QueuePosition[] = [];
      expect(engine.dequeue(queue, 'nonexistent', DEPT_ID)).toBeNull();
    });
  });

  /**
   * 测试 getWaitEstimate 综合方法
   */
  describe('getWaitEstimate', () => {
    it('should return correct wait estimate for patient', () => {
      const queue: QueuePosition[] = [
        { id: 'q_1', patientId: 'patient_1', deptId: DEPT_ID, appointmentId: 'apt_1', position: 1, checkinTime: new Date().toISOString(), status: 'waiting' },
        { id: 'q_2', patientId: 'patient_2', deptId: DEPT_ID, appointmentId: 'apt_2', position: 2, checkinTime: new Date().toISOString(), status: 'waiting' },
        { id: 'q_3', patientId: 'patient_3', deptId: DEPT_ID, appointmentId: 'apt_3', position: 3, checkinTime: new Date().toISOString(), status: 'waiting' }
      ];

      const estimate = engine.getWaitEstimate(queue, DEPT_ID, 'patient_2');

      expect(estimate.deptId).toBe(DEPT_ID);
      expect(estimate.currentQueueLength).toBe(3);
      expect(estimate.estimatedWaitMinutes).toBe(24); // 3 * 8
      expect(estimate.yourPosition).toBe(2);
      expect(estimate.patientsAhead).toBe(1); // 2 - 1
    });
  });

  /**
   * 测试 getQueueSnapshot
   */
  describe('getQueueSnapshot', () => {
    it('should return correct queue snapshot', () => {
      const queue: QueuePosition[] = [
        { id: 'q_1', patientId: 'patient_1', deptId: DEPT_ID, appointmentId: 'apt_1', position: 1, checkinTime: new Date().toISOString(), status: 'waiting' },
        { id: 'q_2', patientId: 'patient_2', deptId: DEPT_ID, appointmentId: 'apt_2', position: 2, checkinTime: new Date().toISOString(), status: 'waiting' }
      ];

      const snapshot = engine.getQueueSnapshot(queue, DEPT_ID);

      expect(snapshot.deptId).toBe(DEPT_ID);
      expect(snapshot.totalWaiting).toBe(2);
      expect(snapshot.positions).toHaveLength(2);
      expect(snapshot.positions[0].patientId).toBe('patient_1');
      expect(snapshot.positions[1].patientId).toBe('patient_2');
    });
  });
});