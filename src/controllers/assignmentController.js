import Assignment from '../models/Assignment.js';
import Submission from '../models/Submission.js';
import Enrollment from '../models/Enrollment.js';
import Course from '../models/Course.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { notify } from '../utils/notify.js';
import { assertCourseOwner } from './courseController.js';

async function assertEnrolled(courseId, user) {
  if (user.role === 'admin') return;
  const enrolled = await Enrollment.findOne({ student: user._id, course: courseId });
  if (!enrolled) throw ApiError.forbidden('Enroll in this course first');
}

export const createAssignment = asyncHandler(async (req, res) => {
  const course = await assertCourseOwner(req.params.courseId, req.user);

  const assignment = await Assignment.create({ ...req.body, course: course._id });

  const students = await Enrollment.find({ course: course._id }).select('student');
  await Promise.all(
    students.map((e) =>
      notify({
        user: e.student,
        type: 'course',
        title: 'New assignment',
        message: `"${assignment.title}" was added to ${course.title}`,
        link: `/learn/${course.slug}`,
      })
    )
  );

  res.status(201).json({ success: true, message: 'Assignment created', data: { assignment } });
});

export const listCourseAssignments = asyncHandler(async (req, res) => {
  const assignments = await Assignment.find({ course: req.params.courseId }).sort('dueDate');

  const isOwner =
    req.user.role === 'admin' ||
    (await Course.exists({ _id: req.params.courseId, instructor: req.user._id }));

  if (isOwner) {
    const counts = await Submission.aggregate([
      { $match: { assignment: { $in: assignments.map((a) => a._id) } } },
      { $group: { _id: '$assignment', total: { $sum: 1 }, graded: { $sum: { $cond: ['$gradedAt', 1, 0] } } } },
    ]);

    const withCounts = assignments.map((a) => {
      const c = counts.find((x) => x._id.equals(a._id));
      return { ...a.toObject(), submissionCount: c?.total || 0, gradedCount: c?.graded || 0 };
    });

    return res.json({ success: true, data: { assignments: withCounts } });
  }

  await assertEnrolled(req.params.courseId, req.user);

  const mySubs = await Submission.find({
    student: req.user._id,
    assignment: { $in: assignments.map((a) => a._id) },
  });

  const withMine = assignments.map((a) => ({
    ...a.toObject(),
    mySubmission: mySubs.find((s) => s.assignment.equals(a._id)) || null,
  }));

  return res.json({ success: true, data: { assignments: withMine } });
});

export const getAssignment = asyncHandler(async (req, res) => {
  const assignment = await Assignment.findById(req.params.id);
  if (!assignment) throw ApiError.notFound('Assignment not found');

  const isOwner =
    req.user.role === 'admin' ||
    (await Course.exists({ _id: assignment.course, instructor: req.user._id }));

  if (!isOwner) await assertEnrolled(assignment.course, req.user);

  const mySubmission = isOwner
    ? null
    : await Submission.findOne({ assignment: assignment._id, student: req.user._id });

  res.json({ success: true, data: { assignment, mySubmission } });
});

export const updateAssignment = asyncHandler(async (req, res) => {
  const assignment = await Assignment.findById(req.params.id);
  if (!assignment) throw ApiError.notFound('Assignment not found');

  await assertCourseOwner(assignment.course, req.user);

  delete req.body.course;
  Object.assign(assignment, req.body);
  await assignment.save();

  res.json({ success: true, message: 'Assignment updated', data: { assignment } });
});

export const deleteAssignment = asyncHandler(async (req, res) => {
  const assignment = await Assignment.findById(req.params.id);
  if (!assignment) throw ApiError.notFound('Assignment not found');

  await assertCourseOwner(assignment.course, req.user);

  await Submission.deleteMany({ assignment: assignment._id });
  await Assignment.findByIdAndDelete(assignment._id);

  res.json({ success: true, message: 'Assignment deleted' });
});

// ---- Submissions ----

export const submitAssignment = asyncHandler(async (req, res) => {
  const assignment = await Assignment.findById(req.params.id);
  if (!assignment) throw ApiError.notFound('Assignment not found');

  await assertEnrolled(assignment.course, req.user);

  const existing = await Submission.findOne({
    assignment: assignment._id,
    student: req.user._id,
  });
  if (existing && existing.status === 'graded') {
    throw ApiError.badRequest('This submission has already been graded');
  }

  const payload = {
    content: req.body.content || '',
    fileUrl: req.file ? `/uploads/${req.file.filename}` : req.body.fileUrl || '',
    fileName: req.file ? req.file.originalname : req.body.fileName || '',
    status: 'submitted',
  };

  const submission = await Submission.findOneAndUpdate(
    { assignment: assignment._id, student: req.user._id },
    { ...payload, course: assignment.course },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  );

  const course = await Course.findById(assignment.course).select('instructor title slug');
  await notify({
    user: course.instructor,
    type: 'grade',
    title: 'New submission',
    message: `${req.user.name} submitted "${assignment.title}"`,
    link: `/instructor/courses/${course._id}/assignments`,
  });

  res.status(201).json({ success: true, message: 'Submitted', data: { submission } });
});

export const listSubmissions = asyncHandler(async (req, res) => {
  const assignment = await Assignment.findById(req.params.id);
  if (!assignment) throw ApiError.notFound('Assignment not found');

  await assertCourseOwner(assignment.course, req.user);

  const submissions = await Submission.find({ assignment: assignment._id })
    .populate('student', 'name email avatar')
    .sort('-createdAt');

  res.json({ success: true, data: { assignment, submissions } });
});

export const gradeSubmission = asyncHandler(async (req, res) => {
  const { grade, feedback = '' } = req.body;

  const submission = await Submission.findById(req.params.submissionId).populate(
    'assignment',
    'title maxPoints course'
  );
  if (!submission) throw ApiError.notFound('Submission not found');

  await assertCourseOwner(submission.course, req.user);

  if (grade < 0 || grade > submission.assignment.maxPoints) {
    throw ApiError.badRequest(`Grade must be between 0 and ${submission.assignment.maxPoints}`);
  }

  submission.grade = grade;
  submission.feedback = feedback;
  submission.gradedBy = req.user._id;
  submission.gradedAt = new Date();
  submission.status = 'graded';
  await submission.save();

  const course = await Course.findById(submission.course).select('slug');
  await notify({
    user: submission.student,
    type: 'grade',
    title: 'Assignment graded',
    message: `You scored ${grade}/${submission.assignment.maxPoints} on "${submission.assignment.title}"`,
    link: `/learn/${course.slug}`,
  });

  res.json({ success: true, message: 'Grade saved', data: { submission } });
});

export const mySubmissions = asyncHandler(async (req, res) => {
  const submissions = await Submission.find({ student: req.user._id })
    .populate('assignment', 'title maxPoints dueDate')
    .populate('course', 'title slug')
    .sort('-createdAt');

  res.json({ success: true, data: { submissions } });
});
