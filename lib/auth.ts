// ============================================================
// lib/auth.ts
// Passwords and login sessions.
// - Passwords are hashed with bcrypt (we never store the password itself).
// - After login we put a signed token (JWT) in an httpOnly cookie.
//   httpOnly = JavaScript in the browser cannot read it; signed = it cannot be faked.
// ============================================================

import { randomUUID } from 'node:crypto';
import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { LOGOUT_ON_SERVER_RESTART, SESSION_COOKIE, SESSION_MAX_HOURS } from './config';
import { connectDb } from './db';
import { HttpError } from './http';
import { User } from './models/User';

export { hashPassword, verifyPassword } from './password';

function secretKey(): Uint8Array {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error('SESSION_SECRET is missing or too short. Add it to .env.local.');
  return new TextEncoder().encode(secret);
}

// A new id each time the server process starts. Tokens carry it, so a restart logs everyone out
// (development only, see LOGOUT_ON_SERVER_RESTART). Kept on globalThis so hot reloads don't change it.
const g = globalThis as typeof globalThis & { aicBootId?: string };
const BOOT_ID = (g.aicBootId ??= randomUUID());

// Log a user in: create the signed token and store it in the cookie.
export async function startSession(userId: string): Promise<void> {
  const token = await new SignJWT({ sub: userId, boot: BOOT_ID })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_HOURS}h`)
    .sign(secretKey());
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    // No maxAge: a browser-session cookie, removed when the browser closes.
  });
}

export async function endSession(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

// Returns the logged-in user's id, or null if there is no valid cookie.
export async function getSessionUserId(): Promise<string | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey());
    if (LOGOUT_ON_SERVER_RESTART && payload.boot !== BOOT_ID) return null; // from before the last restart
    return typeof payload.sub === 'string' ? payload.sub : null;
  } catch {
    return null; // expired or tampered token
  }
}

// For API routes: the user's id, or a 401 error.
export async function requireUserId(): Promise<string> {
  const id = await getSessionUserId();
  if (!id) throw new HttpError(401, 'Please log in first.');
  return id;
}

export type CurrentUser = { id: string; name: string; email: string; plan: 'free' | 'pro'; role: 'user' | 'admin' };

// For pages: the logged-in user (from the database), or null.
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const id = await getSessionUserId();
  if (!id) return null;
  await connectDb();
  const user = await User.findById(id).lean<{ _id: unknown; name: string; email: string; plan?: 'free' | 'pro'; role?: 'user' | 'admin' }>();
  if (!user) return null;
  const role = user.role ?? 'user';
  // Admins always get Pro, whatever is stored in `plan`.
  return { id: String(user._id), name: user.name, email: user.email, plan: role === 'admin' ? 'pro' : (user.plan ?? 'free'), role };
}

// Team members allowed to see the user-testing log: admin accounts, plus any email in FEEDBACK_ADMIN_EMAILS.
export function isFeedbackAdmin(user: Pick<CurrentUser, 'email' | 'role'>): boolean {
  if (user.role === 'admin') return true;
  const list = (process.env.FEEDBACK_ADMIN_EMAILS ?? '').split(',').map((e) => e.trim().toLowerCase());
  return list.includes(user.email.toLowerCase());
}

// For pages that need login: the user, or a redirect to /login.
export async function requirePageUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  return user;
}
