// resumes collection: the structured resume only.
// We store a SHA-256 fingerprint of the raw text (rawTextHash), never the raw CV text itself.
import { Schema, model, models } from 'mongoose';

const resumeSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    rawTextHash: { type: String, required: true },
    parsed: {
      name: String,
      headline: String,
      skills: [String],
      experience: [{ _id: false, role: String, company: String, period: String, highlights: [String] }],
      projects: [{ _id: false, name: String, description: String, tech: [String] }],
      education: [{ _id: false, degree: String, institution: String, year: String }],
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
resumeSchema.index({ userId: 1, createdAt: -1 });

export const Resume = models.Resume || model('Resume', resumeSchema);
