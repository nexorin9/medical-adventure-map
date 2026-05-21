import { Router, Request, Response } from 'express';
import { getQueueByDept } from '../models';

const router = Router();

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

    const queue = await getQueueByDept(deptId);
    res.json({
      success: true,
      data: {
        department_id: deptId,
        queue_positions: queue,
        count: queue.length
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch queue',
      message: error instanceof Error ? error.message : String(error)
    });
  }
});

export default router;