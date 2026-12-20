import { Router } from 'express';
import { getLesson, updateLesson, deleteLesson } from '../controllers/lessonController.js';
import { protect, restrictTo, optionalAuth } from '../middleware/auth.js';

const router = Router();

router.get('/:id', optionalAuth, getLesson);
router.patch('/:id', protect, restrictTo('instructor'), updateLesson);
router.delete('/:id', protect, restrictTo('instructor'), deleteLesson);

export default router;
