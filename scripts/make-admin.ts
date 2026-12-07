// Make an account an admin (always Pro, never pays, can see the testing log), or list accounts.
//   npm run make-admin                      → list accounts and their role/plan
//   npm run make-admin -- someone@mail.com  → make that account an admin
//   npm run make-admin -- someone@mail.com --remove → back to a normal user
// Sign-up can never create an admin; this script is the only way.
import mongoose from 'mongoose';
import { User } from '../lib/models/User';

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is missing. Add it to .env.local.');
  await mongoose.connect(uri);
  const [email, flag] = process.argv.slice(2);

  if (!email) {
    const users = await User.find({}, { email: 1, plan: 1, role: 1 }).sort({ createdAt: 1 }).lean<{ email: string; plan?: string; role?: string }[]>();
    for (const u of users) console.log(`${(u.role ?? 'user').padEnd(5)}  ${(u.plan ?? 'free').padEnd(4)}  ${u.email}`);
    console.log(`\n${users.length} accounts. Run: npm run make-admin -- <email>`);
    return;
  }

  const remove = flag === '--remove';
  const res = await User.updateOne(
    { email: email.trim().toLowerCase() },
    remove ? { $set: { role: 'user' } } : { $set: { role: 'admin', plan: 'pro' } },
  );
  if (res.matchedCount === 0) throw new Error(`No account with that email. Run "npm run make-admin" to list accounts.`);
  console.log(remove ? 'Done: the account is a normal user again (its plan is unchanged).' : 'Done: the account is now an admin with Pro.');
}

main()
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
