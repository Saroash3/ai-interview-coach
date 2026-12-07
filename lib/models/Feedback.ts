// feedback collection: our user-testing log (stage 7), not shown to normal users.
import { Schema, model, models } from 'mongoose';

const feedbackSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User' }, // the team member who logged it
    interviewerName: { type: String, required: true }, // the person we tested with (first name or alias only)
    whatTheyTried: { type: String, required: true },
    whatWentWrong: { type: String, default: '' },
    whatWeFixed: { type: String, default: '' },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
feedbackSchema.index({ userId: 1, createdAt: -1 });
feedbackSchema.index({ createdAt: -1 });

export const Feedback = models.Feedback || model('Feedback', feedbackSchema);
