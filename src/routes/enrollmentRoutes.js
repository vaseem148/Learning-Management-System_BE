import { Router } from 'express';
import { myEnrollments } from '../controllers/enrollmentController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.get('/me', protect, myEnrollments);

export default router;
