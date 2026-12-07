import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AuthForm } from '@/components/AuthForm';
import { getCurrentUser } from '@/lib/auth';

export const metadata: Metadata = { title: 'Log in' };

export default async function LoginPage() {
  if (await getCurrentUser()) redirect('/dashboard');
  return (
    <div className="container-page max-w-md py-12 sm:py-16">
      <h1 className="text-2xl font-bold">Welcome back</h1>
      <p className="mb-6 mt-2 text-muted">Log in to continue practising.</p>
      <AuthForm mode="login" />
    </div>
  );
}
