// mcqTests collection: one multiple-choice test.
// correctIndex and explanation stay on the server until the test is submitted.
import { Schema, model, models } from 'mongoose';

const mcqTestSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    domain: { type: String, required: true },
    seniority: { type: String, enum: ['junior', 'mid', 'senior'], required: true },
    difficulty: { type: String, enum: ['easy', 'medium', 'hard'], required: true },
    questionCount: { type: Number, required: true },
    timed: { type: Boolean, default: false },
    questions: [
      {
        _id: false,
        text: String,
        options: [String],
        correctIndex: Number,
        explanation: String,
        topic: String,
        chosenIndex: { type: Number, default: null },
      },
    ],
    score: Number,
    topicScores: [{ _id: false, topic: String, correct: Number, total: Number, percent: Number }],
    status: { type: String, enum: ['in_progress', 'submitted'], default: 'in_progress' },
    submittedAt: Date,
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
mcqTestSchema.index({ userId: 1, createdAt: -1 });
mcqTestSchema.index({ createdAt: -1 });

export const McqTest = models.McqTest || model('McqTest', mcqTestSchema);
