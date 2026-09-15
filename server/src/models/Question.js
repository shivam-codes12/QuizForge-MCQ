import mongoose from 'mongoose';

const questionSchema = new mongoose.Schema(
  {
    text: {
      type: String,
      required: [true, 'Question text is required'],
      trim: true,
      maxlength: 1000,
    },
    /** Optional code block for "predict the output" style questions */
    codeSnippet: {
      type: String,
      trim: true,
      maxlength: 8000,
      default: '',
    },
    topicId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Topic',
      required: [true, 'Topic is required'],
      index: true,
    },
    /** Denormalized topic name for fast reads / historical clarity */
    topic: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    /** ObjectId of the correct Option document */
    correctAnswer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Option',
      default: null,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    order: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

questionSchema.index({ topicId: 1, isActive: 1, order: 1 });

export default mongoose.model('Question', questionSchema);
