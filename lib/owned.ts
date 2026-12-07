// ============================================================
// lib/owned.ts
// Load a document ONLY if it belongs to the logged-in user.
// Every route that reads or changes one item goes through here, so a user
// can never see or change someone else's interview or test (they get 404).
// ============================================================

import { isValidObjectId } from 'mongoose';
import { connectDb } from './db';
import { HttpError } from './http';
import { Interview } from './models/Interview';
import { McqTest } from './models/McqTest';

/* eslint-disable @typescript-eslint/no-explicit-any */

export async function getOwnedInterview(id: string, userId: string): Promise<any> {
  if (!isValidObjectId(id)) throw new HttpError(404, 'Interview not found.');
  await connectDb();
  const doc = await Interview.findOne({ _id: id, userId }).lean();
  if (!doc) throw new HttpError(404, 'Interview not found.');
  return doc;
}

export async function getOwnedMcq(id: string, userId: string): Promise<any> {
  if (!isValidObjectId(id)) throw new HttpError(404, 'Test not found.');
  await connectDb();
  const doc = await McqTest.findOne({ _id: id, userId }).lean();
  if (!doc) throw new HttpError(404, 'Test not found.');
  return doc;
}
