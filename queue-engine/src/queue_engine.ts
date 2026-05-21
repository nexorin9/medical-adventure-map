/**
 * 排队算法引擎核心
 * 就医冒险地图项目
 *
 * 基于预约时段+签到顺序+平均就诊时长估算等待时间
 * 支持FIFO队列、优先级队列、预约时段分组
 */

import { Appointment, QueuePosition, Department, WaitEstimate, QueueSnapshot } from './queue_types';

export class QueueEngine {
  private avgMinutesPerPatient: number;

  constructor(avgMinutesPerPatient: number = 8) {
    this.avgMinutesPerPatient = avgMinutesPerPatient;
  }

  /**
   * 入队：将患者加入排队队列
   */
  enqueue(
    queue: QueuePosition[],
    patientId: string,
    deptId: string,
    appointmentId: string
  ): QueuePosition {
    const maxPosition = queue.reduce((max, q) => Math.max(max, q.position), 0);
    const newPosition: QueuePosition = {
      id: `q_${Date.now()}_${patientId}`,
      patientId,
      deptId,
      appointmentId,
      position: maxPosition + 1,
      checkinTime: new Date().toISOString(),
      status: 'waiting'
    };
    queue.push(newPosition);
    return newPosition;
  }

  /**
   * 出队：将患者从排队队列移除（签退）
   */
  dequeue(queue: QueuePosition[], patientId: string, deptId: string): QueuePosition | null {
    const index = queue.findIndex(q => q.patientId === patientId && q.deptId === deptId && q.status === 'waiting');
    if (index === -1) return null;

    const removed = queue.splice(index, 1)[0];
    removed.status = 'completed';

    // 更新后续患者位置
    queue.forEach(q => {
      if (q.position > removed.position) {
        q.position -= 1;
      }
    });

    return removed;
  }

  /**
   * 获取患者在队列中的位置
   */
  getPosition(queue: QueuePosition[], patientId: string, deptId: string): number | null {
    const position = queue.find(
      q => q.patientId === patientId && q.deptId === deptId && q.status === 'waiting'
    );
    return position ? position.position : null;
  }

  /**
   * 计算等待时间
   * 基于当前队列表+科室平均就诊时长估算
   */
  calculateWaitTime(queue: QueuePosition[], deptId: string, avgMinutesPerPatient?: number): number {
    const deptQueue = queue.filter(q => q.deptId === deptId && q.status === 'waiting');
    const mins = avgMinutesPerPatient || this.avgMinutesPerPatient;
    return deptQueue.length * mins;
  }

  /**
   * 获取某个科室的排队快照
   */
  getQueueSnapshot(queue: QueuePosition[], deptId: string): QueueSnapshot {
    const deptQueue = queue.filter(q => q.deptId === deptId);
    return {
      deptId,
      totalWaiting: deptQueue.filter(q => q.status === 'waiting').length,
      positions: deptQueue.filter(q => q.status === 'waiting').sort((a, b) => a.position - b.position),
      lastUpdated: new Date().toISOString()
    };
  }

  /**
   * 获取等待估计信息
   */
  getWaitEstimate(
    queue: QueuePosition[],
    deptId: string,
    patientId?: string,
    avgMinutesPerPatient?: number
  ): WaitEstimate {
    const deptQueue = queue.filter(q => q.deptId === deptId && q.status === 'waiting');
    const mins = avgMinutesPerPatient || this.avgMinutesPerPatient;
    const yourPosition = patientId ? this.getPosition(queue, patientId, deptId) : null;

    return {
      deptId,
      currentQueueLength: deptQueue.length,
      estimatedWaitMinutes: deptQueue.length * mins,
      yourPosition,
      patientsAhead: yourPosition ? yourPosition - 1 : null as number | null
    };
  }

  /**
   * 更新平均就诊时长配置
   */
  setAvgMinutesPerPatient(minutes: number): void {
    this.avgMinutesPerPatient = minutes;
  }

  /**
   * 获取平均就诊时长
   */
  getAvgMinutesPerPatient(): number {
    return this.avgMinutesPerPatient;
  }
}

export default QueueEngine;