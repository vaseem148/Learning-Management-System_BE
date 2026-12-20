import { Router } from 'express';
import {
  myCertificates,
  verifyCertificate,
  claimCertificate,
  listCertificates,
} from '../controllers/certificateController.js';
import { protect, restrictTo } from '../middleware/auth.js';

const router = Router();

router.get('/verify/:certificateId', verifyCertificate);
router.get('/me', protect, myCertificates);
router.post('/claim/:courseId', protect, claimCertificate);
router.get('/', protect, restrictTo('admin'), listCertificates);

export default router;
