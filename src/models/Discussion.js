import mongoose from 'mongoose';

const discussionSchema = new mongoose.Schema(
  {
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    lesson: { type: mongoose.Schema.Types.ObjectId, ref: 'Lesson', default: null, index: true },
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, default: '', maxlength: 200 },
    body: { type: String, required: true, maxlength: 5000 },
    parent: { type: mongoose.Schema.Types.ObjectId, ref: 'Discussion', default: null, index: true },
    upvotes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    isResolved: { type: Boolean, default: false },
    isPinned: { type: Boolean, default: false },
    replyCount: { type: Number, default: 0 },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

discussionSchema.virtual('upvoteCount').get(function upvoteCount() {
  return this.upvotes.length;
});

export default mongoose.model('Discussion', discussionSchema);
