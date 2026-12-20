import mongoose from 'mongoose';

const questionSchema = new mongoose.Schema(
  {
    question: { type: String, required: true },
    options: {
      type: [String],
      validate: [(v) => v.length >= 2 && v.length <= 6, 'A question needs 2 to 6 options'],
    },
    correctIndex: { type: Number, required: true, min: 0 },
    explanation: { type: String, default: '' },
    points: { type: Number, default: 1, min: 1 },
  },
  { _id: true }
);

const quizSchema = new mongoose.Schema(
  {
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    lesson: { type: mongoose.Schema.Types.ObjectId, ref: 'Lesson', default: null },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    questions: [questionSchema],
    passingScore: { type: Number, default: 60, min: 0, max: 100 },
    timeLimit: { type: Number, default: 0 }, // minutes, 0 = unlimited
    attemptsAllowed: { type: Number, default: 3, min: 1 },
    isPublished: { type: Boolean, default: true },
  },
  { timestamps: true }
);

quizSchema.virtual('totalPoints').get(function totalPoints() {
  return this.questions.reduce((sum, q) => sum + q.points, 0);
});

quizSchema.set('toJSON', { virtuals: true });
quizSchema.set('toObject', { virtuals: true });

export default mongoose.model('Quiz', quizSchema);
