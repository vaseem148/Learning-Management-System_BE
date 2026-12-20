import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';
import ApiError from '../utils/ApiError.js';

const router = Router();

router.post('/', protect, upload.single('file'), (req, res, next) => {
  if (!req.file) return next(ApiError.badRequest('No file was uploaded'));

  return res.status(201).json({
    success: true,
    message: 'File uploaded',
    data: {
      url: `/uploads/${req.file.filename}`,
      name: req.file.originalname,
      size: req.file.size,
      mimetype: req.file.mimetype,
    },
  });
});

export default router;
