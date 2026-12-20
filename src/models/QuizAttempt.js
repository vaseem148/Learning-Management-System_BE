import mongoose from 'mongoose';

const quizAttemptSchema = new mongoose.Schema(
  {
    quiz: { type: mongoose.Schema.Types.ObjectId, ref: 'Quiz', required: true, index: true },
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
    answers: [
      {
        questionId: { type: mongoose.Schema.Types.ObjectId },
        selectedIndex: { type: Number, default: -1 },
        isCorrect: { type: Boolean, default: false },
      },
    ],
    score: { type: Number, default: 0 }, // percentage
    earnedPoints: { type: Number, default: 0 },
    totalPoints: { type: Number, default: 0 },
    passed: { type: Boolean, default: false },
    timeTaken: { type: Number, default: 0 }, // seconds
    submittedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

quizAttemptSchema.index({ quiz: 1, student: 1 });

export default mongoose.model('QuizAttempt', quizAttemptSchema);
