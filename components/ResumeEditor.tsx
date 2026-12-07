'use client';
// Resume page: 1) upload a PDF or paste text, 2) check and fix what the AI read, 3) save.
import { FileUp, Plus, Save, Trash2, Wand2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { api } from '@/lib/client';
import type { ParsedResume } from '@/lib/schemas';
import { Alert, Spinner } from './ui';

type Exp = ParsedResume['experience'][number];
type Proj = ParsedResume['projects'][number];
type Edu = ParsedResume['education'][number];

const lines = (s: string) => s.split('\n').map((x) => x.trim()).filter(Boolean);
const commas = (s: string) => s.split(',').map((x) => x.trim()).filter(Boolean);

export function ResumeEditor({ saved }: { saved: ParsedResume | null }) {
  const router = useRouter();
  const [mode, setMode] = useState<'pdf' | 'paste'>('pdf');
  const [text, setText] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [draft, setDraft] = useState<ParsedResume | null>(null);
  const [hash, setHash] = useState('');
  const [busy, setBusy] = useState<'' | 'parse' | 'save'>('');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  async function parse() {
    setError('');
    setDone(false);
    setBusy('parse');
    let res;
    if (mode === 'pdf') {
      if (!file) {
        setBusy('');
        return setError('Please choose a PDF file first.');
      }
      const form = new FormData();
      form.append('file', file);
      res = await api<{ parsed: ParsedResume; rawTextHash: string }>('/api/resume/parse', { form });
    } else {
      res = await api<{ parsed: ParsedResume; rawTextHash: string }>('/api/resume/parse', { body: { text } });
    }
    setBusy('');
    if (!res.ok) return setError(res.fields?.text ?? res.error);
    setDraft(res.data.parsed);
    setHash(res.data.rawTextHash);
  }

  async function save() {
    if (!draft) return;
    setBusy('save');
    setError('');
    const res = await api('/api/resume', { body: { parsed: draft, rawTextHash: hash } });
    setBusy('');
    if (!res.ok) return setError(res.error);
    setDone(true);
    setDraft(null);
    setText('');
    setFile(null);
    router.refresh();
  }

  const update = (patch: Partial<ParsedResume>) => setDraft((d) => (d ? { ...d, ...patch } : d));
  const updateItem = <K extends 'experience' | 'projects' | 'education'>(key: K, i: number, patch: Partial<ParsedResume[K][number]>) =>
    setDraft((d) => (d ? { ...d, [key]: d[key].map((item, j) => (j === i ? { ...item, ...patch } : item)) } : d));
  const removeItem = (key: 'experience' | 'projects' | 'education', i: number) =>
    setDraft((d) => (d ? { ...d, [key]: d[key].filter((_, j) => j !== i) } : d));

  return (
    <div className="space-y-6">
      {done && <Alert tone="success" title="Resume saved">Your next interviews can now include questions about your own work.</Alert>}
      {error && <Alert tone="danger">{error}</Alert>}

      {!draft && (
        <section className="card space-y-5" aria-labelledby="upload-h">
          <h2 id="upload-h" className="font-semibold">{saved ? 'Replace your resume' : 'Add your resume'}</h2>
          <div className="inline-flex rounded-xl border border-line-soft bg-surface-alt p-1" role="tablist" aria-label="How to add your resume">
            {(['pdf', 'paste'] as const).map((m) => (
              <button
                key={m}
                role="tab"
                aria-selected={mode === m}
                onClick={() => setMode(m)}
                className={`min-h-10 cursor-pointer rounded-lg px-4 text-sm font-medium ${mode === m ? 'bg-primary text-on-primary' : 'text-muted hover:text-fg'}`}
              >
                {m === 'pdf' ? 'Upload PDF' : 'Paste text'}
              </button>
            ))}
          </div>

          {mode === 'pdf' ? (
            <label htmlFor="pdf" className="flex cursor-pointer flex-col items-center gap-2 rounded-2xl border border-dashed border-line px-6 py-10 text-center hover:border-primary">
              <FileUp className="size-8 text-muted" aria-hidden />
              <span className="font-medium">{file ? file.name : 'Choose a PDF (max 2 MB)'}</span>
              <span className="text-sm text-muted">Text-based PDFs work best. Scanned images cannot be read.</span>
              <input id="pdf" type="file" accept="application/pdf" className="sr-only" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
            </label>
          ) : (
            <div>
              <label htmlFor="resume-text" className="label">Resume text</label>
              <textarea id="resume-text" className="input min-h-56 font-mono text-sm" value={text} onChange={(e) => setText(e.target.value)} placeholder="Paste your resume here…" />
              <p className="hint">{text.length.toLocaleString()} / 20,000 characters</p>
            </div>
          )}

          <button onClick={parse} className="btn btn-primary" disabled={busy !== ''}>
            {busy === 'parse' ? <Spinner label="Reading your resume…" /> : <><Wand2 className="size-4" aria-hidden /> Read my resume</>}
          </button>
        </section>
      )}

      {draft && (
        <section className="card space-y-6" aria-labelledby="check-h">
          <div>
            <h2 id="check-h" className="font-semibold">Check what we read</h2>
            <p className="mt-1 text-sm text-muted">The AI can make mistakes. Fix anything wrong, then save. Resume questions only use what is here.</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="r-name" className="label">Name</label>
              <input id="r-name" className="input" value={draft.name} onChange={(e) => update({ name: e.target.value })} />
            </div>
            <div>
              <label htmlFor="r-head" className="label">Headline</label>
              <input id="r-head" className="input" value={draft.headline} onChange={(e) => update({ headline: e.target.value })} />
            </div>
          </div>
          <div>
            <label htmlFor="r-skills" className="label">Skills</label>
            <input id="r-skills" className="input" defaultValue={draft.skills.join(', ')} onBlur={(e) => update({ skills: commas(e.target.value) })} />
            <p className="hint">Separate with commas.</p>
          </div>

          <ItemSection title="Experience" onAdd={() => update({ experience: [...draft.experience, { role: '', company: '', period: '', highlights: [] } as Exp] })}>
            {draft.experience.map((x, i) => (
              <ItemCard key={i} label={`Experience ${i + 1}`} onRemove={() => removeItem('experience', i)}>
                <div className="grid gap-3 sm:grid-cols-3">
                  <input aria-label="Role" placeholder="Role" className="input" value={x.role} onChange={(e) => updateItem('experience', i, { role: e.target.value })} />
                  <input aria-label="Company" placeholder="Company" className="input" value={x.company} onChange={(e) => updateItem('experience', i, { company: e.target.value })} />
                  <input aria-label="Period" placeholder="2023 – 2024" className="input" value={x.period} onChange={(e) => updateItem('experience', i, { period: e.target.value })} />
                </div>
                <textarea aria-label="Highlights, one per line" placeholder="Highlights, one per line" className="input mt-3 min-h-24 text-sm" defaultValue={x.highlights.join('\n')} onBlur={(e) => updateItem('experience', i, { highlights: lines(e.target.value) })} />
              </ItemCard>
            ))}
          </ItemSection>

          <ItemSection title="Projects" onAdd={() => update({ projects: [...draft.projects, { name: '', description: '', tech: [] } as Proj] })}>
            {draft.projects.map((p, i) => (
              <ItemCard key={i} label={`Project ${i + 1}`} onRemove={() => removeItem('projects', i)}>
                <div className="grid gap-3 sm:grid-cols-2">
                  <input aria-label="Project name" placeholder="Project name" className="input" value={p.name} onChange={(e) => updateItem('projects', i, { name: e.target.value })} />
                  <input aria-label="Tech, comma separated" placeholder="Tech (comma separated)" className="input" defaultValue={p.tech.join(', ')} onBlur={(e) => updateItem('projects', i, { tech: commas(e.target.value) })} />
                </div>
                <textarea aria-label="Description" placeholder="What it does and your part in it" className="input mt-3 min-h-20 text-sm" value={p.description} onChange={(e) => updateItem('projects', i, { description: e.target.value })} />
              </ItemCard>
            ))}
          </ItemSection>

          <ItemSection title="Education" onAdd={() => update({ education: [...draft.education, { degree: '', institution: '', year: '' } as Edu] })}>
            {draft.education.map((ed, i) => (
              <ItemCard key={i} label={`Education ${i + 1}`} onRemove={() => removeItem('education', i)}>
                <div className="grid gap-3 sm:grid-cols-3">
                  <input aria-label="Degree" placeholder="Degree" className="input" value={ed.degree} onChange={(e) => updateItem('education', i, { degree: e.target.value })} />
                  <input aria-label="Institution" placeholder="Institution" className="input" value={ed.institution} onChange={(e) => updateItem('education', i, { institution: e.target.value })} />
                  <input aria-label="Year" placeholder="Year" className="input" value={ed.year} onChange={(e) => updateItem('education', i, { year: e.target.value })} />
                </div>
              </ItemCard>
            ))}
          </ItemSection>

          <div className="flex flex-wrap gap-3 border-t border-line-soft pt-5">
            <button onClick={save} className="btn btn-primary" disabled={busy !== ''}>
              {busy === 'save' ? <Spinner label="Saving…" /> : <><Save className="size-4" aria-hidden /> Save resume</>}
            </button>
            <button onClick={() => setDraft(null)} className="btn btn-ghost" disabled={busy !== ''}>Cancel</button>
          </div>
        </section>
      )}
    </div>
  );
}

function ItemSection({ title, onAdd, children }: { title: string; onAdd: () => void; children: React.ReactNode }) {
  return (
    <fieldset className="space-y-3">
      <div className="flex items-center justify-between">
        <legend className="font-medium">{title}</legend>
        <button type="button" onClick={onAdd} className="btn btn-ghost min-h-9 px-3 text-xs"><Plus className="size-4" aria-hidden /> Add</button>
      </div>
      {children}
    </fieldset>
  );
}

function ItemCard({ label, onRemove, children }: { label: string; onRemove: () => void; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-line-soft bg-surface-alt p-4">
      <div className="mb-3 flex items-center justify-between">
        <span className="text-sm text-muted">{label}</span>
        <button type="button" onClick={onRemove} className="btn btn-ghost min-h-9 px-3 text-xs" aria-label={`Remove ${label}`}><Trash2 className="size-4" aria-hidden /> Remove</button>
      </div>
      {children}
    </div>
  );
}
