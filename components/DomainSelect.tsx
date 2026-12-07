// Domain picker shared by the interview and MCQ setup forms, grouped by field.
import { DOMAIN_GROUPS, type Domain } from '@/lib/config';

export function DomainSelect({ id, value, onChange }: { id: string; value: Domain; onChange: (d: Domain) => void }) {
  return (
    <select id={id} className="input" value={value} onChange={(e) => onChange(e.target.value as Domain)}>
      {DOMAIN_GROUPS.map((g) => (
        <optgroup key={g.group} label={g.group}>
          {g.domains.map((d) => <option key={d} value={d}>{d}</option>)}
        </optgroup>
      ))}
    </select>
  );
}
