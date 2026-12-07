// users collection: one document per account.
import { Schema, model, models, type InferSchemaType } from 'mongoose';

const userSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true }, // bcrypt hash, never the password itself
    name: { type: String, required: true, trim: true },
    plan: { type: String, enum: ['free', 'pro'], default: 'free' }, // simulated payments only
    // 'admin' = project team account: always Pro, never pays, can see the testing log.
    // Sign-up always creates 'user'; only scripts/make-admin.ts can set 'admin'.
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
userSchema.index({ createdAt: -1 });

export type UserDoc = InferSchemaType<typeof userSchema>;
export const User = models.User || model('User', userSchema);
