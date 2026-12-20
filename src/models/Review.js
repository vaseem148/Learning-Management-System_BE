import mongoose from 'mongoose';

const reviewSchema = new mongoose.Schema(
  {
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, default: '', maxlength: 2000 },
  },
  { timestamps: true }
);

reviewSchema.index({ course: 1, student: 1 }, { unique: true });

// Keep the denormalised rating on Course in sync.
reviewSchema.statics.syncCourseRating = async function syncCourseRating(courseId) {
  const [stats] = await this.aggregate([
    { $match: { course: courseId } },
    { $group: { _id: '$course', average: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  await mongoose.model('Course').findByIdAndUpdate(courseId, {
    'rating.average': stats ? Math.round(stats.average * 10) / 10 : 0,
    'rating.count': stats ? stats.count : 0,
  });
};

reviewSchema.post('save', function afterSave(doc) {
  doc.constructor.syncCourseRating(doc.course);
});

reviewSchema.post('findOneAndDelete', function afterDelete(doc) {
  if (doc) doc.constructor.syncCourseRating(doc.course);
});

export default mongoose.model('Review', reviewSchema);
