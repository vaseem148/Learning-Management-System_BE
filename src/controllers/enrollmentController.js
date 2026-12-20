import Enrollment from '../models/Enrollment.js';
import Course from '../models/Course.js';
import Lesson from '../models/Lesson.js';
import Certificate from '../models/Certificate.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { notify } from '../utils/notify.js';
import { issueCertificateFor } from './certificateController.js';

export const enroll = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.courseId).populate('instructor', 'name');
  if (!course) throw ApiError.notFound('Course not found');
  if (course.status !== 'published') throw ApiError.badRequest('This course is not open yet');
  if (course.instructor._id.equals(req.user._id)) {
    throw ApiError.badRequest('You cannot enroll in your own course');
  }

  const existing = await Enrollment.findOne({ student: req.user._id, course: course._id });
  if (existing) throw ApiError.conflict('You are already enrolled in this course');

  const enrollment = await Enrollment.create({
    student: req.user._id,
    course: course._id,
    pricePaid: course.discountPrice ?? course.price,
  });

  await Course.findByIdAndUpdate(course._id, { $inc: { enrolledCount: 1 } });

  await notify({
    user: course.instructor._id,
    type: 'enrollment',
    title: 'New enrollment',
    message: `${req.user.name} joined "${course.title}"`,
    link: `/courses/${course.slug}`,
  });

  res.status(201).json({ success: true, message: 'Enrolled — happy learning!', data: { enrollment } });
});

export const myEnrollments = asyncHandler(async (req, res) => {
  const enrollments = await Enrollment.find({ student: req.user._id })
    .populate({
      path: 'course',
      select: 'title slug thumbnail category level totalLessons totalDuration rating instructor',
      populate: { path: 'instructor', select: 'name avatar' },
    })
    .sort('-updatedAt');

  // A course deleted after enrollment leaves a dangling reference.
  res.json({ success: true, data: { enrollments: enrollments.filter((e) => e.course) } });
});

export const getEnrollment = asyncHandler(async (req, res) => {
  const enrollment = await Enrollment.findOne({
    student: req.user._id,
    course: req.params.courseId,
  }).populate('course', 'title slug totalLessons');

  if (!enrollment) throw ApiError.notFound('You are not enrolled in this course');

  res.json({ success: true, data: { enrollment } });
});

export const toggleLessonComplete = asyncHandler(async (req, res) => {
  const { courseId, lessonId } = req.params;

  const enrollment = await Enrollment.findOne({ student: req.user._id, course: courseId });
  if (!enrollment) throw ApiError.forbidden('You are not enrolled in this course');

  const lesson = await Lesson.findOne({ _id: lessonId, course: courseId });
  if (!lesson) throw ApiError.notFound('Lesson not found in this course');

  const index = enrollment.completedLessons.findIndex((id) => id.equals(lesson._id));
  if (index >= 0) enrollment.completedLessons.splice(index, 1);
  else enrollment.completedLessons.push(lesson._id);

  const totalLessons = await Lesson.countDocuments({ course: courseId });
  enrollment.progress = totalLessons
    ? Math.round((enrollment.completedLessons.length / totalLessons) * 100)
    : 0;
  enrollment.lastAccessedLesson = lesson._id;

  let certificate = null;
  if (enrollment.progress === 100 && !enrollment.completedAt) {
    enrollment.completedAt = new Date();
    enrollment.status = 'completed';
    certificate = await issueCertificateFor(req.user, courseId);
  } else if (enrollment.progress < 100) {
    enrollment.completedAt = null;
    enrollment.status = 'active';
  }

  await enrollment.save();

  res.json({
    success: true,
    message: index >= 0 ? 'Marked as not done' : 'Lesson complete',
    data: { enrollment, certificate },
  });
});

export const updateLastAccessed = asyncHandler(async (req, res) => {
  const enrollment = await Enrollment.findOneAndUpdate(
    { student: req.user._id, course: req.params.courseId },
    { lastAccessedLesson: req.body.lessonId },
    { new: true }
  );
  if (!enrollment) throw ApiError.notFound('You are not enrolled in this course');

  res.json({ success: true, data: { enrollment } });
});

export const unenroll = asyncHandler(async (req, res) => {
  const enrollment = await Enrollment.findOneAndDelete({
    student: req.user._id,
    course: req.params.courseId,
  });
  if (!enrollment) throw ApiError.notFound('You are not enrolled in this course');

  await Course.findByIdAndUpdate(req.params.courseId, { $inc: { enrolledCount: -1 } });
  await Certificate.findOneAndDelete({ student: req.user._id, course: req.params.courseId });

  res.json({ success: true, message: 'You have left the course' });
});

/** Instructor view: everyone enrolled in one of their courses. */
export const courseStudents = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.courseId);
  if (!course) throw ApiError.notFound('Course not found');
  if (req.user.role !== 'admin' && !course.instructor.equals(req.user._id)) {
    throw ApiError.forbidden('This is not your course');
  }

  const enrollments = await Enrollment.find({ course: course._id })
    .populate('student', 'name email avatar')
    .sort('-createdAt');

  res.json({ success: true, data: { enrollments } });
});
