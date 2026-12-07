'use client';
// Change display name.
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { api } from '@/lib/client';
import { Field } from './ui';

export function ProfileForm({ name }: { name: string }) {
  const router = useRouter();
  const [value, setValue] = useState(name);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await api('/api/me/profile', { method: 'PATCH', body: { name: value } });
    setBusy(false);
    setMsg(res.ok ? { ok: true, text: 'Saved.' } : { ok: false, text: res.fields?.name ?? res.error });
    if (res.ok) router.refresh();
  }

  return (
    <form onSubmit={save} className="flex flex-col gap-3 sm:flex-row sm:items-end">
      <div className="flex-1">
        <Field id="profile-name" label="Display name" error={msg && !msg.ok ? msg.text : undefined}>
          <input id="profile-name" className="input" value={value} onChange={(e) => { setValue(e.target.value); setMsg(null); }} autoComplete="name" />
        </Field>
      </div>
      <button className="btn btn-secondary" disabled={busy || value.trim() === name}>Save</button>
      {msg?.ok && <p className="text-sm text-success" role="status">{msg.text}</p>}
    </form>
  );
}
