import Quiz from '../models/Quiz.js';
import QuizAttempt from '../models/QuizAttempt.js';
import Enrollment from '../models/Enrollment.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { assertCourseOwner } from './courseController.js';

/** Strips correct answers so a quiz can be safely sent to a student. */
function forStudent(quiz) {
  const obj = quiz.toObject({ virtuals: true });
  obj.questions = obj.questions.map(({ correctIndex, explanation, ...rest }) => rest);
  return obj;
}

async function assertEnrolled(courseId, user) {
  if (user.role === 'admin') return;
  const enrolled = await Enrollment.findOne({ student: user._id, course: courseId });
  if (!enrolled) throw ApiError.forbidden('Enroll in this course to take the quiz');
}

export const createQuiz = asyncHandler(async (req, res) => {
  const course = await assertCourseOwner(req.params.courseId, req.user);

  const quiz = await Quiz.create({ ...req.body, course: course._id });
  res.status(201).json({ success: true, message: 'Quiz created', data: { quiz } });
});

export const listCourseQuizzes = asyncHandler(async (req, res) => {
  const quizzes = await Quiz.find({ course: req.params.courseId }).sort('createdAt');

  const isOwner =
    req.user.role === 'admin' ||
    (await Quiz.db.model('Course').exists({ _id: req.params.courseId, instructor: req.user._id }));

  if (isOwner) {
    return res.json({ success: true, data: { quizzes } });
  }

  await assertEnrolled(req.params.courseId, req.user);

  const attempts = await QuizAttempt.find({
    student: req.user._id,
    quiz: { $in: quizzes.map((q) => q._id) },
  });

  const withAttempts = quizzes.map((quiz) => ({
    ...forStudent(quiz),
    attempts: attempts.filter((a) => a.quiz.equals(quiz._id)).length,
    bestScore: Math.max(
      0,
      ...attempts.filter((a) => a.quiz.equals(quiz._id)).map((a) => a.score)
    ),
  }));

  return res.json({ success: true, data: { quizzes: withAttempts } });
});

export const getQuiz = asyncHandler(async (req, res) => {
  const quiz = await Quiz.findById(req.params.id);
  if (!quiz) throw ApiError.notFound('Quiz not found');

  const isOwner =
    req.user.role === 'admin' ||
    (await Quiz.db.model('Course').exists({ _id: quiz.course, instructor: req.user._id }));

  if (isOwner) return res.json({ success: true, data: { quiz } });

  await assertEnrolled(quiz.course, req.user);

  const attemptCount = await QuizAttempt.countDocuments({ quiz: quiz._id, student: req.user._id });
  if (attemptCount >= quiz.attemptsAllowed) {
    throw ApiError.forbidden(`You have used all ${quiz.attemptsAllowed} attempts`);
  }

  return res.json({
    success: true,
    data: { quiz: forStudent(quiz), attemptsLeft: quiz.attemptsAllowed - attemptCount },
  });
});

export const updateQuiz = asyncHandler(async (req, res) => {
  const quiz = await Quiz.findById(req.params.id);
  if (!quiz) throw ApiError.notFound('Quiz not found');

  await assertCourseOwner(quiz.course, req.user);

  delete req.body.course;
  Object.assign(quiz, req.body);
  await quiz.save();

  res.json({ success: true, message: 'Quiz updated', data: { quiz } });
});

export const deleteQuiz = asyncHandler(async (req, res) => {
  const quiz = await Quiz.findById(req.params.id);
  if (!quiz) throw ApiError.notFound('Quiz not found');

  await assertCourseOwner(quiz.course, req.user);

  await QuizAttempt.deleteMany({ quiz: quiz._id });
  await Quiz.findByIdAndDelete(quiz._id);

  res.json({ success: true, message: 'Quiz deleted' });
});

export const submitQuiz = asyncHandler(async (req, res) => {
  const { answers = [], timeTaken = 0 } = req.body;

  const quiz = await Quiz.findById(req.params.id);
  if (!quiz) throw ApiError.notFound('Quiz not found');

  await assertEnrolled(quiz.course, req.user);

  const attemptCount = await QuizAttempt.countDocuments({ quiz: quiz._id, student: req.user._id });
  if (attemptCount >= quiz.attemptsAllowed) {
    throw ApiError.forbidden(`You have used all ${quiz.attemptsAllowed} attempts`);
  }

  const answerMap = new Map(answers.map((a) => [String(a.questionId), a.selectedIndex]));

  let earnedPoints = 0;
  const totalPoints = quiz.questions.reduce((sum, q) => sum + q.points, 0);

  const graded = quiz.questions.map((question) => {
    const selectedIndex = answerMap.has(String(question._id))
      ? Number(answerMap.get(String(question._id)))
      : -1;
    const isCorrect = selectedIndex === question.correctIndex;
    if (isCorrect) earnedPoints += question.points;
    return { questionId: question._id, selectedIndex, isCorrect };
  });

  const score = totalPoints ? Math.round((earnedPoints / totalPoints) * 100) : 0;

  const attempt = await QuizAttempt.create({
    quiz: quiz._id,
    student: req.user._id,
    course: quiz.course,
    answers: graded,
    score,
    earnedPoints,
    totalPoints,
    passed: score >= quiz.passingScore,
    timeTaken,
  });

  // The review payload includes the answer key now that the attempt is locked in.
  const review = quiz.questions.map((question) => {
    const result = graded.find((g) => g.questionId.equals(question._id));
    return {
      _id: question._id,
      question: question.question,
      options: question.options,
      correctIndex: question.correctIndex,
      explanation: question.explanation,
      points: question.points,
      selectedIndex: result.selectedIndex,
      isCorrect: result.isCorrect,
    };
  });

  res.status(201).json({
    success: true,
    message: attempt.passed ? 'Passed — nice work!' : 'Not quite, give it another go',
    data: {
      attempt,
      review,
      passingScore: quiz.passingScore,
      attemptsLeft: quiz.attemptsAllowed - attemptCount - 1,
    },
  });
});

export const myAttempts = asyncHandler(async (req, res) => {
  const attempts = await QuizAttempt.find({ quiz: req.params.id, student: req.user._id }).sort(
    '-createdAt'
  );
  res.json({ success: true, data: { attempts } });
});

/** Instructor view: every attempt on one of their quizzes. */
export const quizResults = asyncHandler(async (req, res) => {
  const quiz = await Quiz.findById(req.params.id);
  if (!quiz) throw ApiError.notFound('Quiz not found');

  await assertCourseOwner(quiz.course, req.user);

  const attempts = await QuizAttempt.find({ quiz: quiz._id })
    .populate('student', 'name email avatar')
    .sort('-score');

  const scores = attempts.map((a) => a.score);
  const stats = {
    totalAttempts: attempts.length,
    averageScore: scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0,
    passRate: attempts.length
      ? Math.round((attempts.filter((a) => a.passed).length / attempts.length) * 100)
      : 0,
    highest: scores.length ? Math.max(...scores) : 0,
    lowest: scores.length ? Math.min(...scores) : 0,
  };

  res.json({ success: true, data: { quiz, attempts, stats } });
});
