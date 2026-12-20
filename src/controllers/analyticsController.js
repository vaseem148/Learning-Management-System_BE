import mongoose from 'mongoose';
import User from '../models/User.js';
import Course from '../models/Course.js';
import Lesson from '../models/Lesson.js';
import Enrollment from '../models/Enrollment.js';
import QuizAttempt from '../models/QuizAttempt.js';
import Submission from '../models/Submission.js';
import Certificate from '../models/Certificate.js';
import Discussion from '../models/Discussion.js';
import asyncHandler from '../utils/asyncHandler.js';

const oid = (id) => new mongoose.Types.ObjectId(id);

/** Enrollments per day for the last N days, zero-filled. */
async function enrollmentTrend(match, days = 30) {
  const since = new Date(Date.now() - days * 86400000);

  const rows = await Enrollment.aggregate([
    { $match: { ...match, createdAt: { $gte: since } } },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
        count: { $sum: 1 },
        revenue: { $sum: '$pricePaid' },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  const map = new Map(rows.map((r) => [r._id, r]));
  return Array.from({ length: days }, (_, i) => {
    const date = new Date(since.getTime() + i * 86400000).toISOString().slice(0, 10);
    const row = map.get(date);
    return { date, enrollments: row?.count || 0, revenue: row?.revenue || 0 };
  });
}

/** Student dashboard: progress, streaks and upcoming work. */
export const studentStats = asyncHandler(async (req, res) => {
  const studentId = req.user._id;

  const enrollments = await Enrollment.find({ student: studentId }).populate(
    'course',
    'title slug thumbnail category totalLessons totalDuration'
  );
  const active = enrollments.filter((e) => e.course);

  const totalMinutes = active.reduce(
    (sum, e) => sum + Math.round(((e.course.totalDuration || 0) * e.progress) / 100),
    0
  );

  const [attempts, certificates, submissions] = await Promise.all([
    QuizAttempt.find({ student: studentId }),
    Certificate.countDocuments({ student: studentId }),
    Submission.find({ student: studentId }).populate('assignment', 'title maxPoints dueDate'),
  ]);

  const graded = submissions.filter((s) => s.grade !== null);
  const avgGrade = graded.length
    ? Math.round(
        graded.reduce((sum, s) => sum + (s.grade / (s.assignment?.maxPoints || 100)) * 100, 0) /
          graded.length
      )
    : 0;

  const categoryBreakdown = Object.entries(
    active.reduce((acc, e) => {
      const key = e.course.category;
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {})
  ).map(([name, value]) => ({ name, value }));

  const progressByCourse = active
    .map((e) => ({
      id: e.course._id,
      title: e.course.title,
      slug: e.course.slug,
      thumbnail: e.course.thumbnail,
      progress: e.progress,
      completedLessons: e.completedLessons.length,
      totalLessons: e.course.totalLessons,
    }))
    .sort((a, b) => b.progress - a.progress);

  // Learning streak: consecutive days ending today with any activity.
  const activityDates = new Set(
    [...attempts, ...submissions].map((d) => d.createdAt.toISOString().slice(0, 10))
  );
  active.forEach((e) => activityDates.add(e.updatedAt.toISOString().slice(0, 10)));

  let streak = 0;
  for (let i = 0; i < 365; i += 1) {
    const day = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10);
    if (activityDates.has(day)) streak += 1;
    else if (i > 0) break;
  }

  res.json({
    success: true,
    data: {
      summary: {
        enrolledCourses: active.length,
        completedCourses: active.filter((e) => e.progress === 100).length,
        inProgress: active.filter((e) => e.progress > 0 && e.progress < 100).length,
        certificates,
        hoursLearned: Math.round((totalMinutes / 60) * 10) / 10,
        quizzesTaken: attempts.length,
        avgQuizScore: attempts.length
          ? Math.round(attempts.reduce((s, a) => s + a.score, 0) / attempts.length)
          : 0,
        avgGrade,
        streak,
      },
      progressByCourse,
      categoryBreakdown,
      recentQuizzes: attempts
        .slice(-8)
        .reverse()
        .map((a) => ({ date: a.createdAt.toISOString().slice(0, 10), score: a.score })),
    },
  });
});

/** Instructor dashboard: revenue, engagement and per-course breakdown. */
export const instructorStats = asyncHandler(async (req, res) => {
  const instructorId = req.user._id;

  const courses = await Course.find({ instructor: instructorId });
  const courseIds = courses.map((c) => c._id);

  const [enrollments, attempts, submissions, threads, trend] = await Promise.all([
    Enrollment.find({ course: { $in: courseIds } }),
    QuizAttempt.find({ course: { $in: courseIds } }),
    Submission.find({ course: { $in: courseIds } }),
    Discussion.countDocuments({ course: { $in: courseIds }, parent: null }),
    enrollmentTrend({ course: { $in: courseIds } }, 30),
  ]);

  const totalRevenue = enrollments.reduce((sum, e) => sum + e.pricePaid, 0);
  const completed = enrollments.filter((e) => e.progress === 100).length;

  const perCourse = courses.map((course) => {
    const mine = enrollments.filter((e) => e.course.equals(course._id));
    const avgProgress = mine.length
      ? Math.round(mine.reduce((s, e) => s + e.progress, 0) / mine.length)
      : 0;
    return {
      id: course._id,
      title: course.title,
      slug: course.slug,
      thumbnail: course.thumbnail,
      status: course.status,
      students: mine.length,
      revenue: mine.reduce((s, e) => s + e.pricePaid, 0),
      rating: course.rating.average,
      reviewCount: course.rating.count,
      avgProgress,
      completionRate: mine.length
        ? Math.round((mine.filter((e) => e.progress === 100).length / mine.length) * 100)
        : 0,
    };
  });

  res.json({
    success: true,
    data: {
      summary: {
        totalCourses: courses.length,
        publishedCourses: courses.filter((c) => c.status === 'published').length,
        totalStudents: new Set(enrollments.map((e) => String(e.student))).size,
        totalEnrollments: enrollments.length,
        totalRevenue,
        avgRating: courses.length
          ? Math.round(
              (courses.reduce((s, c) => s + c.rating.average * c.rating.count, 0) /
                Math.max(1, courses.reduce((s, c) => s + c.rating.count, 0))) *
                10
            ) / 10
          : 0,
        completionRate: enrollments.length
          ? Math.round((completed / enrollments.length) * 100)
          : 0,
        pendingGrading: submissions.filter((s) => s.status === 'submitted').length,
        discussions: threads,
        quizAttempts: attempts.length,
      },
      trend,
      perCourse: perCourse.sort((a, b) => b.students - a.students),
      ratingDistribution: [5, 4, 3, 2, 1].map((stars) => ({
        stars,
        count: courses.filter((c) => Math.round(c.rating.average) === stars).length,
      })),
    },
  });
});

/** Admin dashboard: platform-wide totals. */
export const adminStats = asyncHandler(async (req, res) => {
  const [
    users,
    courses,
    enrollments,
    certificates,
    attempts,
    trend,
    topCourses,
    categoryRows,
  ] = await Promise.all([
    User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
    Course.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Enrollment.find().select('pricePaid progress createdAt'),
    Certificate.countDocuments(),
    QuizAttempt.countDocuments(),
    enrollmentTrend({}, 30),
    Course.find({ status: 'published' })
      .sort('-enrolledCount')
      .limit(8)
      .populate('instructor', 'name')
      .select('title slug enrolledCount rating price thumbnail'),
    Course.aggregate([
      { $match: { status: 'published' } },
      { $group: { _id: '$category', courses: { $sum: 1 }, students: { $sum: '$enrolledCount' } } },
      { $sort: { students: -1 } },
    ]),
  ]);

  const roleCount = Object.fromEntries(users.map((u) => [u._id, u.count]));
  const statusCount = Object.fromEntries(courses.map((c) => [c._id, c.count]));

  const [userGrowth] = await Promise.all([
    User.aggregate([
      { $match: { createdAt: { $gte: new Date(Date.now() - 30 * 86400000) } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
  ]);

  res.json({
    success: true,
    data: {
      summary: {
        totalUsers: Object.values(roleCount).reduce((a, b) => a + b, 0),
        students: roleCount.student || 0,
        instructors: roleCount.instructor || 0,
        admins: roleCount.admin || 0,
        totalCourses: Object.values(statusCount).reduce((a, b) => a + b, 0),
        publishedCourses: statusCount.published || 0,
        draftCourses: statusCount.draft || 0,
        totalEnrollments: enrollments.length,
        totalRevenue: enrollments.reduce((s, e) => s + e.pricePaid, 0),
        certificatesIssued: certificates,
        quizAttempts: attempts,
        avgProgress: enrollments.length
          ? Math.round(enrollments.reduce((s, e) => s + e.progress, 0) / enrollments.length)
          : 0,
      },
      trend,
      userGrowth: userGrowth.map((r) => ({ date: r._id, users: r.count })),
      topCourses,
      categories: categoryRows.map((c) => ({
        name: c._id,
        courses: c.courses,
        students: c.students,
      })),
      roleDistribution: [
        { name: 'Students', value: roleCount.student || 0 },
        { name: 'Instructors', value: roleCount.instructor || 0 },
        { name: 'Admins', value: roleCount.admin || 0 },
      ],
    },
  });
});

/** Per-course deep dive for the owning instructor. */
export const courseAnalytics = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.courseId);
  if (!course) return res.status(404).json({ success: false, message: 'Course not found' });
  if (req.user.role !== 'admin' && !course.instructor.equals(req.user._id)) {
    return res.status(403).json({ success: false, message: 'This is not your course' });
  }

  const [enrollments, lessons, attempts, trend] = await Promise.all([
    Enrollment.find({ course: course._id }).populate('student', 'name avatar'),
    Lesson.find({ course: course._id }).sort('order').select('title order'),
    QuizAttempt.find({ course: course._id }),
    enrollmentTrend({ course: oid(course._id) }, 30),
  ]);

  // How many students finished each lesson — reveals where people drop off.
  const lessonCompletion = lessons.map((lesson) => ({
    title: lesson.title,
    completed: enrollments.filter((e) =>
      e.completedLessons.some((id) => id.equals(lesson._id))
    ).length,
  }));

  const buckets = [
    { range: '0%', min: 0, max: 0 },
    { range: '1-25%', min: 1, max: 25 },
    { range: '26-50%', min: 26, max: 50 },
    { range: '51-75%', min: 51, max: 75 },
    { range: '76-99%', min: 76, max: 99 },
    { range: '100%', min: 100, max: 100 },
  ].map((b) => ({
    range: b.range,
    students: enrollments.filter((e) => e.progress >= b.min && e.progress <= b.max).length,
  }));

  res.json({
    success: true,
    data: {
      course: { id: course._id, title: course.title, slug: course.slug },
      summary: {
        students: enrollments.length,
        revenue: enrollments.reduce((s, e) => s + e.pricePaid, 0),
        avgProgress: enrollments.length
          ? Math.round(enrollments.reduce((s, e) => s + e.progress, 0) / enrollments.length)
          : 0,
        completions: enrollments.filter((e) => e.progress === 100).length,
        avgQuizScore: attempts.length
          ? Math.round(attempts.reduce((s, a) => s + a.score, 0) / attempts.length)
          : 0,
        rating: course.rating.average,
      },
      trend,
      lessonCompletion,
      progressDistribution: buckets,
      students: enrollments
        .map((e) => ({
          id: e.student?._id,
          name: e.student?.name,
          avatar: e.student?.avatar,
          progress: e.progress,
          enrolledAt: e.createdAt,
          completedAt: e.completedAt,
        }))
        .sort((a, b) => b.progress - a.progress),
    },
  });
});
