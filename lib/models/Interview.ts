// interviews collection: one mock interview, its questions, answers and scores.
// The rubric for every question is saved at scheduling time and never changed afterwards.
import { Schema, model, models } from 'mongoose';

const rubricPointSchema = new Schema({ id: String, point: String, weight: Number }, { _id: false });

const checkedPointSchema = new Schema(
  { id: String, point: String, weight: Number, result: String, pointsAwarded: Number, evidence: String },
  { _id: false },
);

const questionSchema = new Schema(
  {
    id: { type: String, required: true }, // short id like "q1"
    type: { type: String, enum: ['domain', 'resume'], required: true },
    text: { type: String, required: true },
    rubric: [rubricPointSchema],
    answer: { type: String, default: '' },
    answeredAt: Date,
    // not_answered -> queued -> done   (or failed, then the user can retry)
    gradingStatus: { type: String, enum: ['not_answered', 'queued', 'done', 'failed'], default: 'not_answered' },
    gradingQueuedAt: Date,
    gradingError: String,
    // The checked grading: our clamped key points, plus the AI's text feedback
    grading: {
      keyPoints: [checkedPointSchema],
      factualErrors: [{ _id: false, text: String, why: String }],
      feedback: String,
      modelAnswer: String,
      aiQuestionScore: Number, // kept only to compare in tests; we never use it
      model: String, // which Gemini model scored this answer (models can fall back)
    },
    score: Number, // our computed score 0..100
  },
  { _id: false },
);

const interviewSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    resumeId: { type: Schema.Types.ObjectId, ref: 'Resume' },
    jobTitle: { type: String, required: true },
    jobDescription: { type: String, default: '' },
    domain: { type: String, required: true },
    seniority: { type: String, enum: ['junior', 'mid', 'senior'], required: true },
    difficulty: { type: String, enum: ['easy', 'medium', 'hard'], required: true },
    questionCount: { type: Number, required: true },
    includeResumeQuestions: { type: Boolean, default: true },
    company: {
      name: { type: String, default: '' },
      // each fact keeps the link it came from; empty list = "not found"
      facts: [{ _id: false, text: String, sourceUrl: String, sourceTitle: String }],
      status: { type: String, enum: ['none', 'found', 'not_found', 'unavailable'], default: 'none' },
    },
    scheduledFor: { type: Date, required: true },
    status: { type: String, enum: ['scheduled', 'in_progress', 'completed'], default: 'scheduled' },
    questions: [questionSchema],
    overallScore: Number,
    passMark: Number,
    verdict: { type: String, enum: ['meets', 'not_yet'] },
    summary: { strengths: [String], practise: [String] },
    completedAt: Date,
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
interviewSchema.index({ userId: 1, createdAt: -1 });
interviewSchema.index({ createdAt: -1 });

export const Interview = models.Interview || model('Interview', interviewSchema);
