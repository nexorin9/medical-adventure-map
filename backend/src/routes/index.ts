import { Router } from 'express';
import departmentsRouter from './departments';
import queueRouter from './queue';
import waittimeRouter from './waittime';
import patientRouter from './patient';
import checkinRouter from './checkin';
import checkoutRouter from './checkout';

const router = Router();

router.use('/departments', departmentsRouter);
router.use('/queue', queueRouter);
router.use('/waittime', waittimeRouter);
router.use('/patient', patientRouter);
router.use('/checkin', checkinRouter);
router.use('/checkout', checkoutRouter);

export default router;