import { Router } from 'express';
import {
  listNotifications,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  clearAll,
} from '../controllers/notificationController.js';
import { protect } from '../middleware/auth.js';

const router = Router();
router.use(protect);

router.get('/', listNotifications);
router.patch('/read-all', markAllAsRead);
router.delete('/clear', clearAll);
router.patch('/:id/read', markAsRead);
router.delete('/:id', deleteNotification);

export default router;
