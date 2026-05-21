import { Router, Request, Response } from 'express';
import { getQueueByDept, getDepartmentById } from '../models';

const router = Router();

const DEFAULT_AVG_MINUTES = 8;

router.get('/:deptId', async (req: Request, res: Response) => {
  try {
    const deptId = parseInt(req.params.deptId, 10);
    if (isNaN(deptId)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid department ID',
        message: 'Department ID must be a number'
      });
    }

    const department = await getDepartmentById(deptId);
    const queue = await getQueueByDept(deptId);

    const avgMinutesPerPatient = department?.avg_consulation_minutes || DEFAULT_AVG_MINUTES;
    const totalWaiting = queue.length;
    const estimatedWaitMinutes = totalWaiting * avgMinutesPerPatient;

    res.json({
      success: true,
      data: {
        department_id: deptId,
        department_name: department?.name || 'Unknown',
        queue_count: totalWaiting,
        avg_minutes_per_patient: avgMinutesPerPatient,
        estimated_wait_minutes: estimatedWaitMinutes,
        estimated_wait_formatted: formatWaitTime(estimatedWaitMinutes)
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to calculate wait time',
      message: error instanceof Error ? error.message : String(error)
    });
  }
});

function formatWaitTime(minutes: number): string {
  if (minutes < 60) {
    return `${minutes}分钟`;
  }
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hours}小时${mins}分钟` : `${hours}小时`;
}

export default router;