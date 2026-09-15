import dotenv from 'dotenv';
import mongoose from 'mongoose';
import connectDB from './config/db.js';
import Topic, { slugifyTopic } from './models/Topic.js';
import Question from './models/Question.js';
import Option from './models/Option.js';
import { ensureTopicSchema } from './utils/ensureTopicSchema.js';

dotenv.config();

const seedData = [
  {
    topic: 'JavaScript',
    description: 'Core language fundamentals',
    questions: [
      {
        text: 'Which keyword declares a block-scoped variable in JavaScript?',
        options: ['var', 'let', 'function', 'static'],
        correctOptionIndex: 1,
      },
      {
        text: 'What does === check in JavaScript?',
        options: ['Value only', 'Type only', 'Value and type', 'Reference only'],
        correctOptionIndex: 2,
      },
      {
        text: 'Which method creates a new array with the results of calling a function on every element?',
        options: ['forEach', 'map', 'reduce', 'filter'],
        correctOptionIndex: 1,
      },
      {
        text: 'What is the output type of typeof null?',
        options: ['null', 'undefined', 'object', 'number'],
        correctOptionIndex: 2,
      },
    ],
  },
  {
    topic: 'React',
    description: 'Components, hooks, and JSX',
    questions: [
      {
        text: 'What hook is used for side effects in React function components?',
        options: ['useState', 'useMemo', 'useEffect', 'useRef'],
        correctOptionIndex: 2,
      },
      {
        text: 'In React, props are:',
        options: ['Mutable', 'Immutable', 'Always strings', 'Only used in class components'],
        correctOptionIndex: 1,
      },
      {
        text: 'Which method is used to update state in a class component?',
        options: ['this.changeState()', 'this.setState()', 'this.update()', 'this.state()'],
        correctOptionIndex: 1,
      },
      {
        text: 'What does JSX stand for?',
        options: ['JavaScript XML', 'JSON Extension', 'Java Syntax Extension', 'JavaScript Extra'],
        correctOptionIndex: 0,
      },
    ],
  },
  {
    topic: 'MongoDB',
    description: 'Documents, queries, and operators',
    questions: [
      {
        text: 'Which MongoDB method inserts multiple documents?',
        options: ['insertOne', 'insertMany', 'createMany', 'addMany'],
        correctOptionIndex: 1,
      },
      {
        text: 'What is the default primary key field in a MongoDB document?',
        options: ['id', '_id', 'key', 'pk'],
        correctOptionIndex: 1,
      },
      {
        text: 'Which operator matches values greater than a specified value?',
        options: ['$gt', '$lt', '$eq', '$ne'],
        correctOptionIndex: 0,
      },
      {
        text: 'MongoDB stores data in which format?',
        options: ['Tables', 'BSON documents', 'CSV rows', 'XML nodes'],
        correctOptionIndex: 1,
      },
    ],
  },
];

const labels = ['A', 'B', 'C', 'D'];

const seed = async () => {
  await connectDB();
  await ensureTopicSchema();

  const existing = await Question.countDocuments();
  if (existing > 0) {
    console.log(`Database already has ${existing} questions. Skipping seed.`);
    await mongoose.disconnect();
    return;
  }

  for (const [topicIndex, bundle] of seedData.entries()) {
    const topic = await Topic.create({
      name: bundle.topic,
      slug: slugifyTopic(bundle.topic),
      description: bundle.description,
      isActive: true,
      order: topicIndex + 1,
    });

    for (const [qIndex, item] of bundle.questions.entries()) {
      const question = await Question.create({
        text: item.text,
        topicId: topic._id,
        topic: topic.name,
        correctAnswer: null,
        isActive: true,
        order: qIndex + 1,
      });

      const created = await Option.insertMany(
        item.options.map((text, index) => ({
          questionId: question._id,
          text,
          label: labels[index],
          order: index,
        }))
      );

      question.correctAnswer = created[item.correctOptionIndex]._id;
      await question.save();
    }
  }

  console.log(`Seeded ${seedData.length} topics with questions and options.`);
  await mongoose.disconnect();
};

seed().catch(async (err) => {
  console.error(err);
  await mongoose.disconnect();
  process.exit(1);
});
