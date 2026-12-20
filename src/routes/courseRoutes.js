import { Router } from 'express';
import { z } from 'zod';
import {
  listCourses,
  getCourse,
  createCourse,
  updateCourse,
  deleteCourse,
  publishCourse,
  myCourses,
  addSection,
  updateSection,
  deleteSection,
  addReview,
  listReviews,
} from '../controllers/courseController.js';
import { createLesson, reorderLessons } from '../controllers/lessonController.js';
import {
  enroll,
  getEnrollment,
  toggleLessonComplete,
  updateLastAccessed,
  unenroll,
  courseStudents,
} from '../controllers/enrollmentController.js';
import { createQuiz, listCourseQuizzes } from '../controllers/quizController.js';
import {
  createAssignment,
  listCourseAssignments,
} from '../controllers/assignmentController.js';
import {
  listDiscussions,
  createThread,
} from '../controllers/discussionController.js';
import { courseAnalytics } from '../controllers/analyticsController.js';
import { protect, restrictTo, optionalAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

const courseSchema = z.object({
  title: z.string().min(5, 'Title must be at least 5 characters').max(140),
  subtitle: z.string().max(240).optional(),
  description: z.string().optional(),
  category: z.string().min(1, 'Pick a category'),
  level: z.enum(['Beginner', 'Intermediate', 'Advanced']).optional(),
  language: z.string().optional(),
  thumbnail: z.string().optional(),
  promoVideo: z.string().optional(),
  price: z.number().min(0).optional(),
  discountPrice: z.number().min(0).nullable().optional(),
  tags: z.array(z.string()).optional(),
  requirements: z.array(z.string()).optional(),
  outcomes: z.array(z.string()).optional(),
});

const reviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().max(2000).optional(),
});

// ---- Catalog ----
router.get('/', listCourses);
router.get('/mine/list', protect, restrictTo('instructor'), myCourses);

// ---- Authoring ----
router.post('/', protect, restrictTo('instructor'), validate(courseSchema), createCourse);
router.patch('/:id', protect, restrictTo('instructor'), updateCourse);
router.delete('/:id', protect, restrictTo('instructor'), deleteCourse);
router.patch('/:id/publish', protect, restrictTo('instructor'), publishCourse);

// ---- Sections ----
router.post('/:id/sections', protect, restrictTo('instructor'), addSection);
router.patch('/:id/sections/:sectionId', protect, restrictTo('instructor'), updateSection);
router.delete('/:id/sections/:sectionId', protect, restrictTo('instructor'), deleteSection);

// ---- Lessons (nested) ----
router.post('/:courseId/lessons', protect, restrictTo('instructor'), createLesson);
router.patch('/:courseId/lessons/reorder', protect, restrictTo('instructor'), reorderLessons);

// ---- Enrollment ----
router.post('/:courseId/enroll', protect, enroll);
router.delete('/:courseId/enroll', protect, unenroll);
router.get('/:courseId/enrollment', protect, getEnrollment);
router.patch('/:courseId/lessons/:lessonId/complete', protect, toggleLessonComplete);
router.patch('/:courseId/last-accessed', protect, updateLastAccessed);
router.get('/:courseId/students', protect, restrictTo('instructor'), courseStudents);

// ---- Quizzes & assignments (nested) ----
router.get('/:courseId/quizzes', protect, listCourseQuizzes);
router.post('/:courseId/quizzes', protect, restrictTo('instructor'), createQuiz);
router.get('/:courseId/assignments', protect, listCourseAssignments);
router.post('/:courseId/assignments', protect, restrictTo('instructor'), createAssignment);

// ---- Discussions (nested) ----
router.get('/:courseId/discussions', protect, listDiscussions);
router.post('/:courseId/discussions', protect, createThread);

// ---- Analytics ----
router.get('/:courseId/analytics', protect, restrictTo('instructor'), courseAnalytics);

// ---- Reviews ----
router.get('/:id/reviews', listReviews);
router.post('/:id/reviews', protect, validate(reviewSchema), addReview);

// Keep the catch-all slug route last so it never shadows the paths above.
router.get('/:idOrSlug', optionalAuth, getCourse);

export default router;
