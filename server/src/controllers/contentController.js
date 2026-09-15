import mongoose from 'mongoose';
import Topic, { slugifyTopic } from '../models/Topic.js';
import Question from '../models/Question.js';
import Option from '../models/Option.js';
import Attempt from '../models/Attempt.js';

const LABELS = ['A', 'B', 'C', 'D', 'E', 'F'];

function attachOptions(questions, options) {
  const byQuestion = options.reduce((acc, opt) => {
    const key = String(opt.questionId);
    if (!acc[key]) acc[key] = [];
    acc[key].push(opt);
    return acc;
  }, {});

  return questions.map((q) => ({
    ...q,
    options: byQuestion[String(q._id)] || [],
  }));
}

async function resolveTopic(identifier) {
  if (!identifier) return null;
  const value = decodeURIComponent(String(identifier)).trim();
  if (mongoose.isValidObjectId(value)) {
    return Topic.findById(value);
  }
  return Topic.findOne({
    $or: [{ slug: value.toLowerCase() }, { name: value }],
  });
}

export const getPublicTopics = async (_req, res) => {
  const topics = await Topic.find({ isActive: true }).sort({ order: 1, name: 1 }).lean();

  const counts = await Question.aggregate([
    { $match: { isActive: true, topicId: { $in: topics.map((t) => t._id) } } },
    { $group: { _id: '$topicId', count: { $sum: 1 } } },
  ]);
  const countMap = new Map(counts.map((c) => [String(c._id), c.count]));

  const data = topics
    .map((t) => ({
      _id: t._id,
      topic: t.name,
      name: t.name,
      slug: t.slug,
      description: t.description,
      questionCount: countMap.get(String(t._id)) || 0,
    }))
    .filter((t) => t.questionCount > 0);

  res.json({ success: true, data });
};

export const getQuizByTopic = async (req, res) => {
  const topicDoc = await resolveTopic(req.params.topic);
  if (!topicDoc || !topicDoc.isActive) {
    return res.status(404).json({ success: false, message: 'Topic not found' });
  }

  const questions = await Question.find({ topicId: topicDoc._id, isActive: true })
    .select('_id text codeSnippet topic topicId order')
    .sort({ order: 1, createdAt: 1 })
    .lean();

  if (!questions.length) {
    return res.status(404).json({ success: false, message: 'No questions found for this topic' });
  }

  const options = await Option.find({ questionId: { $in: questions.map((q) => q._id) } })
    .select('_id questionId text label order')
    .sort({ order: 1, label: 1 })
    .lean();

  const payload = attachOptions(questions, options).map((q) => ({
    _id: q._id,
    text: q.text,
    codeSnippet: q.codeSnippet || '',
    topic: topicDoc.name,
    topicId: topicDoc._id,
    options: q.options.map((o) => ({
      _id: o._id,
      text: o.text,
      label: o.label,
    })),
  }));

  res.json({
    success: true,
    data: {
      topic: topicDoc.name,
      topicId: topicDoc._id,
      slug: topicDoc.slug,
      questions: payload,
    },
  });
};

export const submitAttempt = async (req, res) => {
  const { userName, topic, topicId, answers, durationSeconds = 0 } = req.body;

  if (!userName?.trim() || !Array.isArray(answers) || !answers.length) {
    return res.status(400).json({
      success: false,
      message: 'userName and answers are required',
    });
  }

  let topicDoc = null;
  if (topicId && mongoose.isValidObjectId(topicId)) {
    topicDoc = await Topic.findById(topicId);
  } else if (topic?.trim()) {
    topicDoc = await resolveTopic(topic.trim());
  }

  if (!topicDoc) {
    return res.status(404).json({ success: false, message: 'Topic not found' });
  }

  const questions = await Question.find({
    topicId: topicDoc._id,
    isActive: true,
  })
    .sort({ order: 1, createdAt: 1 })
    .lean();

  if (!questions.length) {
    return res.status(404).json({ success: false, message: 'No questions found for this topic' });
  }

  const answerMap = new Map(
    answers
      .filter((a) => a?.questionId)
      .map((a) => [String(a.questionId), a.selectedOptionId || null])
  );

  let score = 0;
  const graded = questions.map((q) => {
    const selected = answerMap.get(String(q._id));
    const isCorrect =
      selected && q.correctAnswer && String(selected) === String(q.correctAnswer);
    if (isCorrect) score += 1;
    return {
      questionId: q._id,
      selectedOptionId: selected && mongoose.isValidObjectId(selected) ? selected : null,
      isCorrect: Boolean(isCorrect),
    };
  });

  const totalQuestions = questions.length;
  const percentage = Math.round((score / totalQuestions) * 100);

  const attempt = await Attempt.create({
    userName: userName.trim(),
    topicId: topicDoc._id,
    topic: topicDoc.name,
    score,
    totalQuestions,
    percentage,
    answers: graded,
    durationSeconds: Number(durationSeconds) || 0,
  });

  const options = await Option.find({
    questionId: { $in: questions.map((q) => q._id) },
  })
    .sort({ order: 1, label: 1 })
    .lean();

  const optionsByQuestion = options.reduce((acc, opt) => {
    const key = String(opt.questionId);
    if (!acc[key]) acc[key] = [];
    acc[key].push(opt);
    return acc;
  }, {});

  const breakdown = graded.map((answer) => {
    const question = questions.find((q) => String(q._id) === String(answer.questionId));
    const opts = optionsByQuestion[String(answer.questionId)] || [];
    return {
      questionId: answer.questionId,
      questionText: question?.text || 'Question removed',
      codeSnippet: question?.codeSnippet || '',
      isCorrect: answer.isCorrect,
      selectedOptionId: answer.selectedOptionId,
      correctOptionId: question?.correctAnswer || null,
      options: opts.map((o) => ({
        _id: o._id,
        label: o.label,
        text: o.text,
        isSelected:
          answer.selectedOptionId && String(o._id) === String(answer.selectedOptionId),
        isCorrect:
          question?.correctAnswer && String(o._id) === String(question.correctAnswer),
      })),
    };
  });

  res.status(201).json({
    success: true,
    data: {
      attemptId: attempt._id,
      userName: attempt.userName,
      topic: attempt.topic,
      topicId: attempt.topicId,
      score: attempt.score,
      totalQuestions: attempt.totalQuestions,
      percentage: attempt.percentage,
      submittedAt: attempt.createdAt,
      breakdown,
    },
  });
};

/* -------------------- Admin: Topics -------------------- */

export const listAdminTopics = async (_req, res) => {
  const topics = await Topic.find().sort({ order: 1, name: 1 }).lean();
  const counts = await Question.aggregate([
    { $group: { _id: '$topicId', total: { $sum: 1 }, active: { $sum: { $cond: ['$isActive', 1, 0] } } } },
  ]);
  const countMap = new Map(counts.map((c) => [String(c._id), c]));

  const data = topics.map((t) => ({
    ...t,
    questionCount: countMap.get(String(t._id))?.total || 0,
    activeQuestionCount: countMap.get(String(t._id))?.active || 0,
  }));

  res.json({ success: true, data });
};

export const createTopic = async (req, res) => {
  const { name, description = '', isActive = true } = req.body;
  if (!name?.trim()) {
    return res.status(400).json({ success: false, message: 'Topic name is required' });
  }

  let slug = slugifyTopic(name);
  if (!slug) {
    return res.status(400).json({ success: false, message: 'Invalid topic name' });
  }

  const exists = await Topic.findOne({
    $or: [{ name: name.trim() }, { slug }],
  });
  if (exists) {
    return res.status(409).json({ success: false, message: 'Topic already exists' });
  }

  const maxOrder = await Topic.findOne().sort({ order: -1 }).select('order').lean();
  const topic = await Topic.create({
    name: name.trim(),
    slug,
    description: String(description || '').trim(),
    isActive: Boolean(isActive),
    order: (maxOrder?.order || 0) + 1,
  });

  res.status(201).json({ success: true, data: topic });
};

export const updateTopic = async (req, res) => {
  const topic = await Topic.findById(req.params.id);
  if (!topic) {
    return res.status(404).json({ success: false, message: 'Topic not found' });
  }

  const { name, description, isActive, order } = req.body;

  if (name?.trim() && name.trim() !== topic.name) {
    const slug = slugifyTopic(name);
    const clash = await Topic.findOne({
      _id: { $ne: topic._id },
      $or: [{ name: name.trim() }, { slug }],
    });
    if (clash) {
      return res.status(409).json({ success: false, message: 'Another topic already uses that name' });
    }
    topic.name = name.trim();
    topic.slug = slug;
    await Question.updateMany({ topicId: topic._id }, { $set: { topic: topic.name } });
  }

  if (description !== undefined) topic.description = String(description).trim();
  if (isActive !== undefined) topic.isActive = Boolean(isActive);
  if (order !== undefined) topic.order = Number(order) || 0;

  await topic.save();
  res.json({ success: true, data: topic });
};

export const deleteTopic = async (req, res) => {
  const topic = await Topic.findById(req.params.id);
  if (!topic) {
    return res.status(404).json({ success: false, message: 'Topic not found' });
  }

  const questionCount = await Question.countDocuments({ topicId: topic._id });
  if (questionCount > 0 && !req.query.force) {
    return res.status(400).json({
      success: false,
      message: `Topic has ${questionCount} question(s). Pass ?force=true to delete topic, questions, and options.`,
    });
  }

  const questions = await Question.find({ topicId: topic._id }).select('_id');
  const ids = questions.map((q) => q._id);
  if (ids.length) {
    await Option.deleteMany({ questionId: { $in: ids } });
    await Question.deleteMany({ topicId: topic._id });
  }
  await topic.deleteOne();

  res.json({ success: true, message: 'Topic deleted' });
};

/* -------------------- Admin: Questions -------------------- */

export const listQuestions = async (req, res) => {
  const filter = {};
  if (req.query.topicId && mongoose.isValidObjectId(req.query.topicId)) {
    filter.topicId = req.query.topicId;
  } else if (req.query.topic) {
    filter.topic = req.query.topic;
  }

  const questions = await Question.find(filter).sort({ order: 1, createdAt: -1 }).lean();
  const options = await Option.find({ questionId: { $in: questions.map((q) => q._id) } })
    .sort({ order: 1, label: 1 })
    .lean();

  res.json({ success: true, data: attachOptions(questions, options) });
};

function validateOptionsPayload(options, correctOptionIndex) {
  if (!Array.isArray(options) || options.length < 2) {
    return 'At least two options are required';
  }
  if (options.length > LABELS.length) {
    return 'Maximum 6 options allowed';
  }
  if (
    correctOptionIndex === undefined ||
    correctOptionIndex < 0 ||
    correctOptionIndex >= options.length
  ) {
    return 'correctOptionIndex must point to a valid option';
  }
  const cleaned = options.map((o) => String(o).trim());
  if (cleaned.some((t) => !t)) {
    return 'Options cannot be empty';
  }
  return null;
}

export const createQuestion = async (req, res) => {
  const {
    text,
    topicId,
    options,
    correctOptionIndex,
    isActive = true,
    codeSnippet = '',
  } = req.body;

  if (!text?.trim() || !topicId) {
    return res.status(400).json({ success: false, message: 'text and topicId are required' });
  }

  const topic = await Topic.findById(topicId);
  if (!topic) {
    return res.status(404).json({ success: false, message: 'Topic not found' });
  }

  const optionError = validateOptionsPayload(options, correctOptionIndex);
  if (optionError) {
    return res.status(400).json({ success: false, message: optionError });
  }

  const cleanedOptions = options.map((o) => String(o).trim());
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const maxOrder = await Question.findOne({ topicId: topic._id })
      .sort({ order: -1 })
      .select('order')
      .session(session)
      .lean();

    const [question] = await Question.create(
      [
        {
          text: text.trim(),
          codeSnippet: String(codeSnippet || '').replace(/\r\n/g, '\n').trimEnd(),
          topicId: topic._id,
          topic: topic.name,
          correctAnswer: null,
          isActive: Boolean(isActive),
          order: (maxOrder?.order || 0) + 1,
        },
      ],
      { session }
    );

    const optionDocs = cleanedOptions.map((optText, index) => ({
      questionId: question._id,
      text: optText,
      label: LABELS[index],
      order: index,
    }));

    const createdOptions = await Option.insertMany(optionDocs, { session });
    question.correctAnswer = createdOptions[correctOptionIndex]._id;
    await question.save({ session });
    await session.commitTransaction();

    res.status(201).json({
      success: true,
      data: { ...question.toObject(), options: createdOptions },
    });
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
};

export const updateQuestion = async (req, res) => {
  const question = await Question.findById(req.params.id);
  if (!question) {
    return res.status(404).json({ success: false, message: 'Question not found' });
  }

  const { text, topicId, options, correctOptionIndex, isActive, order, codeSnippet } = req.body;

  if (topicId && String(topicId) !== String(question.topicId)) {
    const topic = await Topic.findById(topicId);
    if (!topic) {
      return res.status(404).json({ success: false, message: 'Topic not found' });
    }
    question.topicId = topic._id;
    question.topic = topic.name;
  }

  if (text?.trim()) question.text = text.trim();
  if (codeSnippet !== undefined) {
    question.codeSnippet = String(codeSnippet || '').replace(/\r\n/g, '\n').trimEnd();
  }
  if (isActive !== undefined) question.isActive = Boolean(isActive);
  if (order !== undefined) question.order = Number(order) || 0;

  if (options) {
    const optionError = validateOptionsPayload(options, correctOptionIndex);
    if (optionError) {
      return res.status(400).json({ success: false, message: optionError });
    }

    const cleanedOptions = options.map((o) => String(o).trim());
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      await Option.deleteMany({ questionId: question._id }).session(session);

      const optionDocs = cleanedOptions.map((optText, index) => ({
        questionId: question._id,
        text: optText,
        label: LABELS[index],
        order: index,
      }));
      const createdOptions = await Option.insertMany(optionDocs, { session });
      question.correctAnswer = createdOptions[correctOptionIndex]._id;
      await question.save({ session });
      await session.commitTransaction();

      return res.json({
        success: true,
        data: { ...question.toObject(), options: createdOptions },
      });
    } catch (error) {
      await session.abortTransaction();
      throw error;
    } finally {
      session.endSession();
    }
  }

  await question.save();
  const existingOptions = await Option.find({ questionId: question._id })
    .sort({ order: 1, label: 1 })
    .lean();

  res.json({
    success: true,
    data: { ...question.toObject(), options: existingOptions },
  });
};

export const deleteQuestion = async (req, res) => {
  const question = await Question.findById(req.params.id);
  if (!question) {
    return res.status(404).json({ success: false, message: 'Question not found' });
  }

  await Option.deleteMany({ questionId: question._id });
  await question.deleteOne();

  res.json({ success: true, message: 'Question deleted' });
};

export const getQuestion = async (req, res) => {
  const question = await Question.findById(req.params.id).lean();
  if (!question) {
    return res.status(404).json({ success: false, message: 'Question not found' });
  }
  const options = await Option.find({ questionId: question._id })
    .sort({ order: 1, label: 1 })
    .lean();
  res.json({ success: true, data: { ...question, options } });
};
