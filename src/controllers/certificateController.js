import { customAlphabet } from 'nanoid';
import Certificate from '../models/Certificate.js';
import Course from '../models/Course.js';
import Enrollment from '../models/Enrollment.js';
import QuizAttempt from '../models/QuizAttempt.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { notify } from '../utils/notify.js';

const nanoid = customAlphabet('ABCDEFGHJKLMNPQRSTUVWXYZ0123456789', 10);

/**
 * Issues a certificate for a finished course. Idempotent — returns the
 * existing certificate if one was already issued.
 */
export async function issueCertificateFor(user, courseId) {
  const existing = await Certificate.findOne({ student: user._id, course: courseId });
  if (existing) return existing;

  const course = await Course.findById(courseId).populate('instructor', 'name');
  if (!course) return null;

  // Average of the student's best quiz scores becomes the final score.
  const attempts = await QuizAttempt.find({ student: user._id, course: courseId });
  const bestByQuiz = new Map();
  attempts.forEach((a) => {
    const prev = bestByQuiz.get(String(a.quiz)) ?? 0;
    if (a.score > prev) bestByQuiz.set(String(a.quiz), a.score);
  });
  const scores = [...bestByQuiz.values()];
  const finalScore = scores.length
    ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
    : null;

  const certificate = await Certificate.create({
    certificateId: `LMS-${nanoid()}`,
    student: user._id,
    course: course._id,
    studentName: user.name,
    courseTitle: course.title,
    instructorName: course.instructor?.name || '',
    finalScore,
  });

  await notify({
    user: user._id,
    type: 'certificate',
    title: 'Certificate unlocked',
    message: `You completed "${course.title}" — your certificate is ready`,
    link: `/certificates/${certificate.certificateId}`,
  });

  return certificate;
}

export const myCertificates = asyncHandler(async (req, res) => {
  const certificates = await Certificate.find({ student: req.user._id })
    .populate('course', 'title slug thumbnail category')
    .sort('-issuedAt');

  res.json({ success: true, data: { certificates } });
});

/** Public verification endpoint — no auth needed. */
export const verifyCertificate = asyncHandler(async (req, res) => {
  const certificate = await Certificate.findOne({ certificateId: req.params.certificateId })
    .populate('course', 'title slug thumbnail category level totalDuration')
    .populate('student', 'name avatar');

  if (!certificate) throw ApiError.notFound('No certificate found with that ID');

  res.json({ success: true, data: { certificate, valid: true } });
});

export const claimCertificate = asyncHandler(async (req, res) => {
  const enrollment = await Enrollment.findOne({
    student: req.user._id,
    course: req.params.courseId,
  });

  if (!enrollment) throw ApiError.forbidden('You are not enrolled in this course');
  if (enrollment.progress < 100) {
    throw ApiError.badRequest(`Finish the course first — you are at ${enrollment.progress}%`);
  }

  const certificate = await issueCertificateFor(req.user, req.params.courseId);

  res.json({ success: true, message: 'Certificate ready', data: { certificate } });
});

/** Admin view of every certificate issued on the platform. */
export const listCertificates = asyncHandler(async (req, res) => {
  const certificates = await Certificate.find()
    .populate('student', 'name email')
    .populate('course', 'title')
    .sort('-issuedAt')
    .limit(200);

  res.json({ success: true, data: { certificates } });
});
