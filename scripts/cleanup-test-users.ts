// scripts/cleanup-test-users.ts — removes accounts made during manual testing
// (emails ending in @interviewcoach.test, except the demo user) and their data.
import mongoose from 'mongoose';
import { connectDb } from '../lib/db';
import { Feedback } from '../lib/models/Feedback';
import { Interview } from '../lib/models/Interview';
import { McqTest } from '../lib/models/McqTest';
import { Resume } from '../lib/models/Resume';
import { User } from '../lib/models/User';

async function main() {
  await connectDb();
  const users = await User.find({ email: { $regex: /@interviewcoach\.test$/, $ne: 'demo@interviewcoach.test' } });
  for (const u of users) {
    await Promise.all([Resume.deleteMany({ userId: u._id }), Interview.deleteMany({ userId: u._id }), McqTest.deleteMany({ userId: u._id }), Feedback.deleteMany({ userId: u._id })]);
    await User.deleteOne({ _id: u._id });
  }
  console.log(`Removed ${users.length} test account(s).`);
  await mongoose.disconnect();
}
main();
