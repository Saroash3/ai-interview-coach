// ============================================================
// lib/db.ts
// Opens ONE connection to MongoDB and reuses it.
// In development Next.js reloads files often, so we keep the connection
// on `globalThis` to avoid opening a new one on every reload.
// ============================================================

import mongoose from 'mongoose';

type Cache = { conn: typeof mongoose | null; promise: Promise<typeof mongoose> | null };
const globalForDb = globalThis as unknown as { mongooseCache?: Cache };
const cache: Cache = globalForDb.mongooseCache ?? { conn: null, promise: null };
globalForDb.mongooseCache = cache;

export async function connectDb(): Promise<typeof mongoose> {
  if (cache.conn) return cache.conn;
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is missing. Add it to .env.local (see .env.example).');
  if (!cache.promise) {
    cache.promise = mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  }
  try {
    cache.conn = await cache.promise;
  } catch (err) {
    cache.promise = null; // allow a retry on the next request
    throw err;
  }
  return cache.conn;
}
