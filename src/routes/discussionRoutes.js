import { Router } from 'express';
import {
  getThread,
  replyToThread,
  toggleUpvote,
  toggleResolved,
  togglePinned,
  deletePost,
} from '../controllers/discussionController.js';
import { protect, restrictTo } from '../middleware/auth.js';

const router = Router();
router.use(protect);

router.get('/:id', getThread);
router.post('/:id/replies', replyToThread);
router.patch('/:id/upvote', toggleUpvote);
router.patch('/:id/resolve', toggleResolved);
router.patch('/:id/pin', restrictTo('instructor'), togglePinned);
router.delete('/:id', deletePost);

export default router;
