import { Router, Request, Response } from 'express';
import { removeFromQueue } from '../models';

const router = Router();

router.post('/', async (req: Request, res: Response) => {
  try {
    const { patientId, deptId } = req.body;

    if (!patientId || !deptId) {
      return res.status(400).json({
        success: false,
        error: 'Missing required parameters',
        message: 'patientId and deptId are required'
      });
    }

    const deptIdNum = parseInt(deptId, 10);
    if (isNaN(deptIdNum)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid department ID',
        message: 'Department ID must be a number'
      });
    }

    await removeFromQueue(patientId, deptIdNum);

    res.json({
      success: true,
      data: {
        patient_id: patientId,
        department_id: deptIdNum,
        message: '签退成功，已离开排队队列'
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to check out',
      message: error instanceof Error ? error.message : String(error)
    });
  }
});

export default router;