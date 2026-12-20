import mongoose from 'mongoose';
import slugify from 'slugify';

const sectionSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    order: { type: Number, default: 0 },
  },
  { _id: true }
);

const courseSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, 'Title is required'], trim: true, maxlength: 140 },
    slug: { type: String, unique: true, index: true },
    subtitle: { type: String, default: '', maxlength: 240 },
    description: { type: String, default: '' },
    category: {
      type: String,
      required: true,
      enum: [
        'Web Development',
        'Data Science',
        'Mobile Development',
        'Design',
        'Business',
        'Marketing',
        'Cloud & DevOps',
        'Cyber Security',
        'AI & Machine Learning',
      ],
    },
    level: { type: String, enum: ['Beginner', 'Intermediate', 'Advanced'], default: 'Beginner' },
    language: { type: String, default: 'English' },
    thumbnail: { type: String, default: '' },
    promoVideo: { type: String, default: '' },
    price: { type: Number, default: 0, min: 0 },
    discountPrice: { type: Number, default: null, min: 0 },
    instructor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    sections: [sectionSchema],
    tags: [{ type: String }],
    requirements: [{ type: String }],
    outcomes: [{ type: String }],
    status: { type: String, enum: ['draft', 'published', 'archived'], default: 'draft', index: true },
    rating: {
      average: { type: Number, default: 0, min: 0, max: 5 },
      count: { type: Number, default: 0 },
    },
    enrolledCount: { type: Number, default: 0 },
    totalLessons: { type: Number, default: 0 },
    totalDuration: { type: Number, default: 0 }, // minutes
    isFeatured: { type: Boolean, default: false },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

courseSchema.index({ title: 'text', subtitle: 'text', description: 'text', tags: 'text' });

courseSchema.pre('save', function makeSlug(next) {
  if (this.isModified('title') || !this.slug) {
    const base = slugify(this.title, { lower: true, strict: true });
    this.slug = `${base}-${this._id.toString().slice(-6)}`;
  }
  return next();
});

courseSchema.virtual('effectivePrice').get(function effectivePrice() {
  return this.discountPrice ?? this.price;
});

export default mongoose.model('Course', courseSchema);
