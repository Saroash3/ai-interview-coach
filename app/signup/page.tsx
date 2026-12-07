import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AuthForm } from '@/components/AuthForm';
import { getCurrentUser } from '@/lib/auth';
import { FREE_INTERVIEWS_PER_MONTH } from '@/lib/config';

export const metadata: Metadata = { title: 'Sign up' };

export default async function SignupPage() {
  if (await getCurrentUser()) redirect('/dashboard');
  return (
    <div className="container-page max-w-md py-12 sm:py-16">
      <h1 className="text-2xl font-bold">Create your account</h1>
      <p className="mb-6 mt-2 text-muted">Free plan: {FREE_INTERVIEWS_PER_MONTH} mock interviews a month and unlimited MCQ tests.</p>
      <AuthForm mode="signup" />
    </div>
  );
}
