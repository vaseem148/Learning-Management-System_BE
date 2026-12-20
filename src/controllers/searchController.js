import Course from '../models/Course.js';
import User from '../models/User.js';
import Lesson from '../models/Lesson.js';
import Enrollment from '../models/Enrollment.js';
import asyncHandler from '../utils/asyncHandler.js';

/** Powers the command palette — courses, instructors and (if enrolled) lessons. */
export const globalSearch = asyncHandler(async (req, res) => {
  const { q = '', limit = 5 } = req.query;
  const term = q.trim();

  if (term.length < 2) {
    return res.json({ success: true, data: { courses: [], instructors: [], lessons: [] } });
  }

  const rx = new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');

  const [courses, instructors] = await Promise.all([
    Course.find({ status: 'published', $or: [{ title: rx }, { subtitle: rx }, { tags: rx }] })
      .select('title slug thumbnail category level price rating enrolledCount')
      .populate('instructor', 'name')
      .limit(Number(limit)),
    User.find({ role: 'instructor', $or: [{ name: rx }, { headline: rx }] })
      .select('name avatar headline')
      .limit(Number(limit)),
  ]);

  // Lesson results only make sense for courses the user can actually open.
  let lessons = [];
  if (req.user) {
    const enrolled = await Enrollment.find({ student: req.user._id }).select('course');
    const owned = await Course.find({ instructor: req.user._id }).select('_id');
    const accessible = [...enrolled.map((e) => e.course), ...owned.map((c) => c._id)];

    if (accessible.length) {
      lessons = await Lesson.find({ course: { $in: accessible }, title: rx })
        .select('title type course duration')
        .populate('course', 'title slug')
        .limit(Number(limit));
    }
  }

  return res.json({ success: true, data: { courses, instructors, lessons } });
});

/** Distinct filter values for the course catalog sidebar. */
export const searchFacets = asyncHandler(async (req, res) => {
  const [categories, levels, priceRange] = await Promise.all([
    Course.aggregate([
      { $match: { status: 'published' } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    Course.aggregate([
      { $match: { status: 'published' } },
      { $group: { _id: '$level', count: { $sum: 1 } } },
    ]),
    Course.aggregate([
      { $match: { status: 'published' } },
      { $group: { _id: null, min: { $min: '$price' }, max: { $max: '$price' } } },
    ]),
  ]);

  res.json({
    success: true,
    data: {
      categories: categories.map((c) => ({ name: c._id, count: c.count })),
      levels: levels.map((l) => ({ name: l._id, count: l.count })),
      priceRange: { min: priceRange[0]?.min ?? 0, max: priceRange[0]?.max ?? 0 },
    },
  });
});
