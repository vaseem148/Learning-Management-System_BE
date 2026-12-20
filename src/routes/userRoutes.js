import { Router } from 'express';
import {
  listUsers,
  getUser,
  updateUserRole,
  toggleUserActive,
  deleteUser,
} from '../controllers/userController.js';
import { protect, restrictTo } from '../middleware/auth.js';

const router = Router();

router.get('/', protect, restrictTo('admin'), listUsers);
router.get('/:id', getUser);
router.patch('/:id/role', protect, restrictTo('admin'), updateUserRole);
router.patch('/:id/active', protect, restrictTo('admin'), toggleUserActive);
router.delete('/:id', protect, restrictTo('admin'), deleteUser);

export default router;
