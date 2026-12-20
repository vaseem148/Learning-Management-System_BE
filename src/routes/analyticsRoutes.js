import { Router } from 'express';
import {
  studentStats,
  instructorStats,
  adminStats,
  courseAnalytics,
} from '../controllers/analyticsController.js';
import { protect, restrictTo } from '../middleware/auth.js';

const router = Router();
router.use(protect);

router.get('/student', studentStats);
router.get('/instructor', restrictTo('instructor'), instructorStats);
router.get('/admin', restrictTo('admin'), adminStats);
router.get('/course/:courseId', restrictTo('instructor'), courseAnalytics);

export default router;
