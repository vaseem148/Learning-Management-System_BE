import Lesson from '../models/Lesson.js';
import Course from '../models/Course.js';
import Enrollment from '../models/Enrollment.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { assertCourseOwner, refreshCourseStats } from './courseController.js';

export const createLesson = asyncHandler(async (req, res) => {
  const course = await assertCourseOwner(req.params.courseId, req.user);

  if (!course.sections.id(req.body.section)) {
    throw ApiError.badRequest('That section does not belong to this course');
  }

  const order =
    req.body.order ??
    (await Lesson.countDocuments({ course: course._id, section: req.body.section }));

  const lesson = await Lesson.create({ ...req.body, course: course._id, order });
  await refreshCourseStats(course._id);

  res.status(201).json({ success: true, message: 'Lesson added', data: { lesson } });
});

export const updateLesson = asyncHandler(async (req, res) => {
  const lesson = await Lesson.findById(req.params.id);
  if (!lesson) throw ApiError.notFound('Lesson not found');

  await assertCourseOwner(lesson.course, req.user);

  delete req.body.course;
  Object.assign(lesson, req.body);
  await lesson.save();
  await refreshCourseStats(lesson.course);

  res.json({ success: true, message: 'Lesson updated', data: { lesson } });
});

export const deleteLesson = asyncHandler(async (req, res) => {
  const lesson = await Lesson.findById(req.params.id);
  if (!lesson) throw ApiError.notFound('Lesson not found');

  await assertCourseOwner(lesson.course, req.user);

  await Lesson.findByIdAndDelete(lesson._id);
  await Enrollment.updateMany(
    { course: lesson.course },
    { $pull: { completedLessons: lesson._id } }
  );
  await refreshCourseStats(lesson.course);

  res.json({ success: true, message: 'Lesson deleted' });
});

export const reorderLessons = asyncHandler(async (req, res) => {
  const course = await assertCourseOwner(req.params.courseId, req.user);
  const { lessons } = req.body; // [{ id, order, section }]

  if (!Array.isArray(lessons)) throw ApiError.badRequest('Expected a lessons array');

  await Promise.all(
    lessons.map(({ id, order, section }) =>
      Lesson.updateOne(
        { _id: id, course: course._id },
        { order, ...(section ? { section } : {}) }
      )
    )
  );

  const updated = await Lesson.find({ course: course._id }).sort('order');
  res.json({ success: true, message: 'Order saved', data: { lessons: updated } });
});

export const getLesson = asyncHandler(async (req, res) => {
  const lesson = await Lesson.findById(req.params.id);
  if (!lesson) throw ApiError.notFound('Lesson not found');

  const course = await Course.findById(lesson.course);
  const isOwner =
    req.user && (req.user.role === 'admin' || course.instructor.equals(req.user._id));
  const enrolled =
    req.user && (await Enrollment.findOne({ student: req.user._id, course: lesson.course }));

  if (!lesson.isPreview && !isOwner && !enrolled) {
    throw ApiError.forbidden('Enroll in this course to open the lesson');
  }

  res.json({ success: true, data: { lesson } });
});
