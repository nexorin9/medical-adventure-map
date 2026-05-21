import { Router, Request, Response } from 'express';
import { addToQueue, getQueueByDept } from '../models';

const router = Router();

router.post('/', async (req: Request, res: Response) => {
  try {
    const { patientId, deptId, appointmentId } = req.body;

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

    // Check if patient already in queue for this department
    const existingQueue = await getQueueByDept(deptIdNum);
    const alreadyInQueue = existingQueue.some(q => q.patient_id === patientId);

    if (alreadyInQueue) {
      return res.status(409).json({
        success: false,
        error: 'Patient already in queue',
        message: '该患者已在当前科室排队队列中'
      });
    }

    const queueId = await addToQueue(patientId, deptIdNum, appointmentId);

    // Get updated queue position
    const updatedQueue = await getQueueByDept(deptIdNum);
    const position = updatedQueue.findIndex(q => q.patient_id === patientId) + 1;

    res.json({
      success: true,
      data: {
        queue_id: queueId,
        patient_id: patientId,
        department_id: deptIdNum,
        position: position,
        message: '签到成功，已加入排队队列'
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to check in',
      message: error instanceof Error ? error.message : String(error)
    });
  }
});

export default router;