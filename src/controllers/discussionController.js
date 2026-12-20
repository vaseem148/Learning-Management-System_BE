import Discussion from '../models/Discussion.js';
import Course from '../models/Course.js';
import Enrollment from '../models/Enrollment.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { notify } from '../utils/notify.js';

/** Course instructors, admins and enrolled students may take part. */
async function assertParticipant(courseId, user) {
  if (user.role === 'admin') return true;
  const isInstructor = await Course.exists({ _id: courseId, instructor: user._id });
  if (isInstructor) return true;
  const enrolled = await Enrollment.exists({ student: user._id, course: courseId });
  if (!enrolled) throw ApiError.forbidden('Only enrolled students can join this discussion');
  return false;
}

export const listDiscussions = asyncHandler(async (req, res) => {
  const { lesson, search, resolved, sort = 'recent', page = 1, limit = 20 } = req.query;

  await assertParticipant(req.params.courseId, req.user);

  const filter = { course: req.params.courseId, parent: null };
  if (lesson) filter.lesson = lesson;
  if (resolved === 'true') filter.isResolved = true;
  if (resolved === 'false') filter.isResolved = false;
  if (search) {
    filter.$or = [{ title: new RegExp(search, 'i') }, { body: new RegExp(search, 'i') }];
  }

  const sortMap = { recent: '-createdAt', top: '-replyCount', oldest: 'createdAt' };
  const skip = (Number(page) - 1) * Number(limit);

  const [threads, total] = await Promise.all([
    Discussion.find(filter)
      .populate('author', 'name avatar role')
      .populate('lesson', 'title')
      .sort(`-isPinned ${sortMap[sort] || '-createdAt'}`)
      .skip(skip)
      .limit(Number(limit)),
    Discussion.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: { threads, total, page: Number(page), pages: Math.ceil(total / Number(limit)) },
  });
});

export const getThread = asyncHandler(async (req, res) => {
  const thread = await Discussion.findById(req.params.id)
    .populate('author', 'name avatar role')
    .populate('lesson', 'title');
  if (!thread) throw ApiError.notFound('Thread not found');

  await assertParticipant(thread.course, req.user);

  const replies = await Discussion.find({ parent: thread._id })
    .populate('author', 'name avatar role')
    .sort('createdAt');

  res.json({ success: true, data: { thread, replies } });
});

export const createThread = asyncHandler(async (req, res) => {
  const { title, body, lesson } = req.body;

  await assertParticipant(req.params.courseId, req.user);

  const thread = await Discussion.create({
    course: req.params.courseId,
    lesson: lesson || null,
    author: req.user._id,
    title,
    body,
  });

  const course = await Course.findById(req.params.courseId).select('instructor title slug');
  if (!course.instructor.equals(req.user._id)) {
    await notify({
      user: course.instructor,
      type: 'reply',
      title: 'New question',
      message: `${req.user.name} asked in "${course.title}"`,
      link: `/learn/${course.slug}?tab=discussion`,
    });
  }

  await thread.populate('author', 'name avatar role');
  res.status(201).json({ success: true, message: 'Question posted', data: { thread } });
});

export const replyToThread = asyncHandler(async (req, res) => {
  const parent = await Discussion.findById(req.params.id);
  if (!parent) throw ApiError.notFound('Thread not found');
  if (parent.parent) throw ApiError.badRequest('You cannot reply to a reply');

  await assertParticipant(parent.course, req.user);

  const reply = await Discussion.create({
    course: parent.course,
    lesson: parent.lesson,
    author: req.user._id,
    body: req.body.body,
    parent: parent._id,
  });

  parent.replyCount += 1;
  await parent.save();

  if (!parent.author.equals(req.user._id)) {
    const course = await Course.findById(parent.course).select('slug');
    await notify({
      user: parent.author,
      type: 'reply',
      title: 'New reply',
      message: `${req.user.name} replied to your question`,
      link: `/learn/${course.slug}?thread=${parent._id}`,
    });
  }

  await reply.populate('author', 'name avatar role');
  res.status(201).json({ success: true, message: 'Reply posted', data: { reply } });
});

export const toggleUpvote = asyncHandler(async (req, res) => {
  const post = await Discussion.findById(req.params.id);
  if (!post) throw ApiError.notFound('Post not found');

  await assertParticipant(post.course, req.user);

  const index = post.upvotes.findIndex((id) => id.equals(req.user._id));
  if (index >= 0) post.upvotes.splice(index, 1);
  else post.upvotes.push(req.user._id);
  await post.save();

  res.json({
    success: true,
    data: { upvoteCount: post.upvotes.length, upvoted: index < 0 },
  });
});

export const toggleResolved = asyncHandler(async (req, res) => {
  const thread = await Discussion.findById(req.params.id);
  if (!thread) throw ApiError.notFound('Thread not found');

  const isInstructor = await Course.exists({ _id: thread.course, instructor: req.user._id });
  const canResolve = req.user.role === 'admin' || isInstructor || thread.author.equals(req.user._id);
  if (!canResolve) throw ApiError.forbidden('Only the author or instructor can resolve this');

  thread.isResolved = !thread.isResolved;
  await thread.save();

  res.json({
    success: true,
    message: thread.isResolved ? 'Marked resolved' : 'Reopened',
    data: { thread },
  });
});

export const togglePinned = asyncHandler(async (req, res) => {
  const thread = await Discussion.findById(req.params.id);
  if (!thread) throw ApiError.notFound('Thread not found');

  const isInstructor = await Course.exists({ _id: thread.course, instructor: req.user._id });
  if (req.user.role !== 'admin' && !isInstructor) {
    throw ApiError.forbidden('Only the instructor can pin threads');
  }

  thread.isPinned = !thread.isPinned;
  await thread.save();

  res.json({ success: true, message: thread.isPinned ? 'Pinned' : 'Unpinned', data: { thread } });
});

export const deletePost = asyncHandler(async (req, res) => {
  const post = await Discussion.findById(req.params.id);
  if (!post) throw ApiError.notFound('Post not found');

  const isInstructor = await Course.exists({ _id: post.course, instructor: req.user._id });
  const canDelete = req.user.role === 'admin' || isInstructor || post.author.equals(req.user._id);
  if (!canDelete) throw ApiError.forbidden('You cannot delete this post');

  if (post.parent) {
    await Discussion.findByIdAndUpdate(post.parent, { $inc: { replyCount: -1 } });
  } else {
    await Discussion.deleteMany({ parent: post._id });
  }
  await Discussion.findByIdAndDelete(post._id);

  res.json({ success: true, message: 'Deleted' });
});
