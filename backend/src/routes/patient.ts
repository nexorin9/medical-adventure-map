import { Router, Request, Response } from 'express';
import { getAppointmentsByPatient, getQueueByDept } from '../models';

const router = Router();

router.get('/:patientId', async (req: Request, res: Response) => {
  try {
    const { patientId } = req.params;

    if (!patientId) {
      return res.status(400).json({
        success: false,
        error: 'Invalid patient ID',
        message: 'Patient ID is required'
      });
    }

    const appointments = await getAppointmentsByPatient(patientId);

    // Get queue positions for each department
    const queueInfo: Record<string, { position: number; department_id: number }[]> = {};

    for (const apt of appointments) {
      if (apt.status === 'confirmed') {
        const queue = await getQueueByDept(apt.department_id);
        const patientQueueEntry = queue.find(q => q.patient_id === patientId);
        if (patientQueueEntry) {
          if (!queueInfo[apt.department_id.toString()]) {
            queueInfo[apt.department_id.toString()] = [];
          }
          queueInfo[apt.department_id.toString()].push({
            position: patientQueueEntry.position,
            department_id: apt.department_id
          });
        }
      }
    }

    res.json({
      success: true,
      data: {
        patient_id: patientId,
        appointments: appointments,
        queue_positions: queueInfo
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch patient info',
      message: error instanceof Error ? error.message : String(error)
    });
  }
});

export default router;