import { Router } from 'express';
import {
  getQuiz,
  updateQuiz,
  deleteQuiz,
  submitQuiz,
  myAttempts,
  quizResults,
} from '../controllers/quizController.js';
import { protect, restrictTo } from '../middleware/auth.js';

const router = Router();
router.use(protect);

router.get('/:id', getQuiz);
router.patch('/:id', restrictTo('instructor'), updateQuiz);
router.delete('/:id', restrictTo('instructor'), deleteQuiz);
router.post('/:id/submit', submitQuiz);
router.get('/:id/attempts', myAttempts);
router.get('/:id/results', restrictTo('instructor'), quizResults);

export default router;
