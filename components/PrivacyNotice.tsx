// Shown wherever a resume is uploaded: users must know where their text goes.
import { ShieldAlert } from 'lucide-react';

export function PrivacyNotice() {
  return (
    <div className="flex gap-3 rounded-xl border border-info/40 bg-info-bg p-4 text-sm" role="note">
      <ShieldAlert className="mt-0.5 size-5 shrink-0 text-info" aria-hidden />
      <div>
        <p className="font-semibold">Your resume text is sent to Google&apos;s AI (Gemini)</p>
        <p className="mt-1 text-fg/90">
          We send the text to Google to read it into sections. On the free tier Google may use it to improve its products, so
          remove anything you would not want shared (phone number, address). We only save the sections you confirm below, never the
          original text or file.
        </p>
      </div>
    </div>
  );
}
