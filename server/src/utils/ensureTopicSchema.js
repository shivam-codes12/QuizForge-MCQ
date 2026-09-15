import Topic, { slugifyTopic } from '../models/Topic.js';
import Question from '../models/Question.js';
import Attempt from '../models/Attempt.js';

/**
 * Ensures a Topic document exists for every legacy string topic on questions/attempts,
 * and backfills topicId on questions and attempts.
 */
export async function ensureTopicSchema() {
  const questions = await Question.find({}).select('_id topic topicId').lean();
  const attemptTopics = await Attempt.distinct('topic');
  const names = new Set([
    ...questions.map((q) => q.topic).filter(Boolean),
    ...attemptTopics.filter(Boolean),
  ]);

  const topicByName = new Map();
  const existing = await Topic.find({}).lean();
  for (const t of existing) {
    topicByName.set(t.name.toLowerCase(), t);
  }

  for (const name of names) {
    const key = name.trim().toLowerCase();
    if (topicByName.has(key)) continue;

    let slug = slugifyTopic(name);
    if (!slug) slug = `topic-${Date.now()}`;

    const slugTaken = await Topic.findOne({ slug });
    if (slugTaken) slug = `${slug}-${Date.now().toString(36)}`;

    const created = await Topic.create({
      name: name.trim(),
      slug,
      description: '',
      isActive: true,
    });
    topicByName.set(key, created.toObject());
  }

  const ops = [];
  for (const q of questions) {
    if (q.topicId || !q.topic) continue;
    const topic = topicByName.get(q.topic.trim().toLowerCase());
    if (!topic) continue;
    ops.push(
      Question.updateOne(
        { _id: q._id },
        { $set: { topicId: topic._id, topic: topic.name } }
      )
    );
  }
  if (ops.length) await Promise.all(ops);

  const attempts = await Attempt.find({
    $or: [{ topicId: null }, { topicId: { $exists: false } }],
  })
    .select('_id topic')
    .lean();

  const attemptOps = [];
  for (const a of attempts) {
    if (!a.topic) continue;
    const topic = topicByName.get(a.topic.trim().toLowerCase());
    if (!topic) continue;
    attemptOps.push(Attempt.updateOne({ _id: a._id }, { $set: { topicId: topic._id } }));
  }
  if (attemptOps.length) await Promise.all(attemptOps);

  return {
    topics: topicByName.size,
    questionsLinked: ops.length,
    attemptsLinked: attemptOps.length,
  };
}
