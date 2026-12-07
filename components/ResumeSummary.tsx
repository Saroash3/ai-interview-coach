// Read-only view of a saved resume.
import type { ParsedResume } from '@/lib/schemas';

export function ResumeSummary({ resume }: { resume: ParsedResume }) {
  return (
    <div className="space-y-5 text-sm">
      <div>
        <p className="text-lg font-semibold">{resume.name || 'No name'}</p>
        <p className="text-muted">{resume.headline}</p>
      </div>
      {resume.skills.length > 0 && (
        <ul className="flex flex-wrap gap-2" aria-label="Skills">
          {resume.skills.map((s) => <li key={s} className="chip">{s}</li>)}
        </ul>
      )}
      {resume.experience.length > 0 && (
        <div>
          <h3 className="font-medium text-muted">Experience</h3>
          <ul className="mt-2 space-y-2">
            {resume.experience.map((x, i) => (
              <li key={i}><span className="font-medium">{x.role}</span> · {x.company} <span className="text-muted">({x.period})</span></li>
            ))}
          </ul>
        </div>
      )}
      {resume.projects.length > 0 && (
        <div>
          <h3 className="font-medium text-muted">Projects</h3>
          <ul className="mt-2 space-y-2">
            {resume.projects.map((p, i) => (
              <li key={i}><span className="font-medium">{p.name}</span>{p.tech.length > 0 && <span className="text-muted"> · {p.tech.join(', ')}</span>}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
