import { Router } from 'express';
import {
  getAssignment,
  updateAssignment,
  deleteAssignment,
  submitAssignment,
  listSubmissions,
  gradeSubmission,
  mySubmissions,
} from '../controllers/assignmentController.js';
import { protect, restrictTo } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';

const router = Router();
router.use(protect);

router.get('/submissions/mine', mySubmissions);
router.get('/:id', getAssignment);
router.patch('/:id', restrictTo('instructor'), updateAssignment);
router.delete('/:id', restrictTo('instructor'), deleteAssignment);
router.post('/:id/submit', upload.single('file'), submitAssignment);
router.get('/:id/submissions', restrictTo('instructor'), listSubmissions);
router.patch('/:id/submissions/:submissionId/grade', restrictTo('instructor'), gradeSubmission);

export default router;
