import { Router, Request, Response } from 'express';
import { getAllDepartments } from '../models';

const router = Router();

router.get('/', async (_req: Request, res: Response) => {
  try {
    const departments = await getAllDepartments();
    res.json({
      success: true,
      data: departments
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch departments',
      message: error instanceof Error ? error.message : String(error)
    });
  }
});

export default router;