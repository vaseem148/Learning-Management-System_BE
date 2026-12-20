import mongoose from 'mongoose';
import Course from '../models/Course.js';
import Lesson from '../models/Lesson.js';
import Enrollment from '../models/Enrollment.js';
import Review from '../models/Review.js';
import Quiz from '../models/Quiz.js';
import Assignment from '../models/Assignment.js';
import Discussion from '../models/Discussion.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';

/** Throws unless the requester owns the course (admins bypass). */
async function assertCourseOwner(courseId, user) {
  const course = await Course.findById(courseId);
  if (!course) throw ApiError.notFound('Course not found');
  if (user.role !== 'admin' && !course.instructor.equals(user._id)) {
    throw ApiError.forbidden('This is not your course');
  }
  return course;
}

/** Recomputes the denormalised lesson count and total duration. */
async function refreshCourseStats(courseId) {
  const [stats] = await Lesson.aggregate([
    { $match: { course: new mongoose.Types.ObjectId(courseId) } },
    { $group: { _id: null, totalLessons: { $sum: 1 }, totalDuration: { $sum: '$duration' } } },
  ]);
  await Course.findByIdAndUpdate(courseId, {
    totalLessons: stats?.totalLessons || 0,
    totalDuration: stats?.totalDuration || 0,
  });
}

export const listCourses = asyncHandler(async (req, res) => {
  const {
    search,
    category,
    level,
    minPrice,
    maxPrice,
    minRating,
    instructor,
    free,
    sort = '-createdAt',
    page = 1,
    limit = 12,
  } = req.query;

  const filter = { status: 'published' };
  if (category) filter.category = category;
  if (level) filter.level = level;
  if (instructor) filter.instructor = instructor;
  if (minRating) filter['rating.average'] = { $gte: Number(minRating) };
  if (free === 'true') filter.price = 0;
  if (minPrice || maxPrice) {
    filter.price = {
      ...(filter.price || {}),
      ...(minPrice ? { $gte: Number(minPrice) } : {}),
      ...(maxPrice ? { $lte: Number(maxPrice) } : {}),
    };
  }
  if (search) {
    filter.$or = [
      { title: new RegExp(search, 'i') },
      { subtitle: new RegExp(search, 'i') },
      { tags: new RegExp(search, 'i') },
    ];
  }

  const sortMap = {
    popular: '-enrolledCount',
    rating: '-rating.average',
    newest: '-createdAt',
    'price-low': 'price',
    'price-high': '-price',
  };

  const skip = (Number(page) - 1) * Number(limit);
  const [courses, total] = await Promise.all([
    Course.find(filter)
      .populate('instructor', 'name avatar headline')
      .sort(sortMap[sort] || sort)
      .skip(skip)
      .limit(Number(limit)),
    Course.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: {
      courses,
      total,
      page: Number(page),
      pages: Math.ceil(total / Number(limit)),
    },
  });
});

export const getCourse = asyncHandler(async (req, res) => {
  const { idOrSlug } = req.params;
  const query = mongoose.isValidObjectId(idOrSlug) ? { _id: idOrSlug } : { slug: idOrSlug };

  const course = await Course.findOne(query).populate('instructor', 'name avatar headline bio social');
  if (!course) throw ApiError.notFound('Course not found');

  const isOwner = req.user && (req.user.role === 'admin' || course.instructor._id.equals(req.user._id));
  if (course.status !== 'published' && !isOwner) throw ApiError.notFound('Course not found');

  const lessons = await Lesson.find({ course: course._id }).sort('order');

  let enrollment = null;
  if (req.user) {
    enrollment = await Enrollment.findOne({ student: req.user._id, course: course._id });
  }
  const hasAccess = Boolean(enrollment) || Boolean(isOwner);

  // Lesson bodies stay hidden until the student enrolls.
  const visibleLessons = lessons.map((lesson) => {
    const obj = lesson.toObject();
    if (!hasAccess && !lesson.isPreview) {
      return { ...obj, content: '', videoUrl: '', resources: [], locked: true };
    }
    return { ...obj, locked: false };
  });

  const reviews = await Review.find({ course: course._id })
    .populate('student', 'name avatar')
    .sort('-createdAt')
    .limit(10);

  res.json({
    success: true,
    data: {
      course,
      lessons: visibleLessons,
      reviews,
      enrollment,
      hasAccess,
      isOwner: Boolean(isOwner),
    },
  });
});

export const createCourse = asyncHandler(async (req, res) => {
  const course = await Course.create({ ...req.body, instructor: req.user._id });
  res.status(201).json({ success: true, message: 'Course created', data: { course } });
});

export const updateCourse = asyncHandler(async (req, res) => {
  await assertCourseOwner(req.params.id, req.user);

  const blocked = ['instructor', 'enrolledCount', 'rating', 'slug'];
  blocked.forEach((key) => delete req.body[key]);

  const course = await Course.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });

  res.json({ success: true, message: 'Course updated', data: { course } });
});

export const deleteCourse = asyncHandler(async (req, res) => {
  const course = await assertCourseOwner(req.params.id, req.user);

  await Promise.all([
    Lesson.deleteMany({ course: course._id }),
    Enrollment.deleteMany({ course: course._id }),
    Quiz.deleteMany({ course: course._id }),
    Assignment.deleteMany({ course: course._id }),
    Discussion.deleteMany({ course: course._id }),
    Review.deleteMany({ course: course._id }),
  ]);
  await Course.findByIdAndDelete(course._id);

  res.json({ success: true, message: 'Course and all its content deleted' });
});

export const publishCourse = asyncHandler(async (req, res) => {
  const course = await assertCourseOwner(req.params.id, req.user);

  if (course.status !== 'published') {
    const lessonCount = await Lesson.countDocuments({ course: course._id });
    if (lessonCount === 0) throw ApiError.badRequest('Add at least one lesson before publishing');
  }

  course.status = course.status === 'published' ? 'draft' : 'published';
  await course.save();

  res.json({
    success: true,
    message: course.status === 'published' ? 'Course is now live' : 'Course moved back to draft',
    data: { course },
  });
});

export const myCourses = asyncHandler(async (req, res) => {
  const courses = await Course.find({ instructor: req.user._id }).sort('-createdAt');
  res.json({ success: true, data: { courses } });
});

// ---- Sections ----

export const addSection = asyncHandler(async (req, res) => {
  const course = await assertCourseOwner(req.params.id, req.user);

  course.sections.push({ title: req.body.title, order: course.sections.length });
  await course.save();

  res.status(201).json({ success: true, message: 'Section added', data: { course } });
});

export const updateSection = asyncHandler(async (req, res) => {
  const course = await assertCourseOwner(req.params.id, req.user);

  const section = course.sections.id(req.params.sectionId);
  if (!section) throw ApiError.notFound('Section not found');

  if (req.body.title !== undefined) section.title = req.body.title;
  if (req.body.order !== undefined) section.order = req.body.order;
  await course.save();

  res.json({ success: true, message: 'Section updated', data: { course } });
});

export const deleteSection = asyncHandler(async (req, res) => {
  const course = await assertCourseOwner(req.params.id, req.user);

  const section = course.sections.id(req.params.sectionId);
  if (!section) throw ApiError.notFound('Section not found');

  section.deleteOne();
  await course.save();
  await Lesson.deleteMany({ course: course._id, section: req.params.sectionId });
  await refreshCourseStats(course._id);

  res.json({ success: true, message: 'Section and its lessons deleted', data: { course } });
});

// ---- Reviews ----

export const addReview = asyncHandler(async (req, res) => {
  const { rating, comment } = req.body;

  const enrolled = await Enrollment.findOne({ student: req.user._id, course: req.params.id });
  if (!enrolled) throw ApiError.forbidden('Only enrolled students can review this course');

  const review = await Review.findOneAndUpdate(
    { course: req.params.id, student: req.user._id },
    { rating, comment },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  ).populate('student', 'name avatar');

  await Review.syncCourseRating(new mongoose.Types.ObjectId(req.params.id));

  res.status(201).json({ success: true, message: 'Review saved', data: { review } });
});

export const listReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ course: req.params.id })
    .populate('student', 'name avatar')
    .sort('-createdAt');

  res.json({ success: true, data: { reviews } });
});

export { assertCourseOwner, refreshCourseStats };
