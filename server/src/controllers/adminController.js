import Question from '../models/Question.js';
import Option from '../models/Option.js';
import Attempt from '../models/Attempt.js';
import Topic from '../models/Topic.js';

export const getDashboardStats = async (_req, res) => {
  const [attemptCount, questionCount, topicCount, topicStats, recentAttempts] = await Promise.all([
    Attempt.countDocuments(),
    Question.countDocuments({ isActive: true }),
    Topic.countDocuments({ isActive: true }),
    Attempt.aggregate([
      {
        $group: {
          _id: '$topic',
          attempts: { $sum: 1 },
          avgPercentage: { $avg: '$percentage' },
          avgScore: { $avg: '$score' },
        },
      },
      {
        $project: {
          _id: 0,
          topic: '$_id',
          attempts: 1,
          avgPercentage: { $round: ['$avgPercentage', 1] },
          avgScore: { $round: ['$avgScore', 1] },
        },
      },
      { $sort: { attempts: -1 } },
    ]),
    Attempt.find()
      .sort({ createdAt: -1 })
      .limit(8)
      .select('userName topic topicId score totalQuestions percentage createdAt')
      .lean(),
  ]);

  res.json({
    success: true,
    data: {
      attemptCount,
      questionCount,
      topicCount,
      topicStats,
      recentAttempts,
    },
  });
};

export const getAttempts = async (req, res) => {
  const { topic, topicId, search, page = 1, limit = 20 } = req.query;
  const filter = {};

  if (topicId) filter.topicId = topicId;
  else if (topic) filter.topic = topic;

  if (search?.trim()) {
    filter.userName = { $regex: search.trim(), $options: 'i' };
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [items, total] = await Promise.all([
    Attempt.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .select('userName topic topicId score totalQuestions percentage durationSeconds createdAt')
      .lean(),
    Attempt.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: {
      items,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum) || 1,
      },
    },
  });
};

export const getAttemptDetail = async (req, res) => {
  const attempt = await Attempt.findById(req.params.id).lean();
  if (!attempt) {
    return res.status(404).json({ success: false, message: 'Attempt not found' });
  }

  const questionIds = attempt.answers.map((a) => a.questionId);
  const [questions, options] = await Promise.all([
    Question.find({ _id: { $in: questionIds } }).lean(),
    Option.find({ questionId: { $in: questionIds } }).sort({ order: 1, label: 1 }).lean(),
  ]);

  const questionMap = new Map(questions.map((q) => [String(q._id), q]));
  const optionsByQuestion = options.reduce((acc, opt) => {
    const key = String(opt.questionId);
    if (!acc[key]) acc[key] = [];
    acc[key].push(opt);
    return acc;
  }, {});

  const breakdown = attempt.answers.map((answer) => {
    const question = questionMap.get(String(answer.questionId));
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
        isSelected: answer.selectedOptionId && String(o._id) === String(answer.selectedOptionId),
        isCorrect: question?.correctAnswer && String(o._id) === String(question.correctAnswer),
      })),
    };
  });

  res.json({
    success: true,
    data: {
      ...attempt,
      breakdown,
    },
  });
};
