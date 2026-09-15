import mongoose from 'mongoose';

const optionSchema = new mongoose.Schema(
  {
    questionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Question',
      required: true,
      index: true,
    },
    text: {
      type: String,
      required: [true, 'Option text is required'],
      trim: true,
      maxlength: 2000,
    },
    label: {
      type: String,
      enum: ['A', 'B', 'C', 'D', 'E', 'F'],
      required: true,
    },
    order: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

optionSchema.index({ questionId: 1, label: 1 }, { unique: true });
optionSchema.index({ questionId: 1, order: 1 });

export default mongoose.model('Option', optionSchema);
