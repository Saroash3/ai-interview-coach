// Score-over-time line chart, drawn as plain SVG (no chart library).
// Interviews are circles, MCQ tests are squares, so colour is not the only difference.
// A hidden table gives screen-reader users the same numbers.
import type { ChartPoint } from '@/lib/stats';
import { formatDate } from '@/lib/format';

const W = 640;
const H = 220;
const PAD = { l: 36, r: 12, t: 12, b: 28 };

export function ScoreChart({ points }: { points: ChartPoint[] }) {
  const innerW = W - PAD.l - PAD.r;
  const innerH = H - PAD.t - PAD.b;
  const x = (i: number) => PAD.l + (points.length === 1 ? innerW / 2 : (i / (points.length - 1)) * innerW);
  const y = (score: number) => PAD.t + innerH - (score / 100) * innerH;
  const path = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(p.score).toFixed(1)}`).join(' ');

  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={`Score over time, ${points.length} results, latest ${points.at(-1)?.score ?? 0} out of 100`}>
        {[0, 25, 50, 75, 100].map((v) => (
          <g key={v}>
            <line x1={PAD.l} x2={W - PAD.r} y1={y(v)} y2={y(v)} stroke="var(--border-soft)" strokeWidth="1" />
            <text x={PAD.l - 8} y={y(v) + 4} textAnchor="end" fontSize="11" fill="var(--text-muted)">{v}</text>
          </g>
        ))}
        <path d={path} fill="none" stroke="var(--primary)" strokeWidth="2.5" strokeLinejoin="round" />
        {points.map((p, i) =>
          p.kind === 'interview' ? (
            <circle key={i} cx={x(i)} cy={y(p.score)} r="5" fill="var(--bg)" stroke="var(--primary)" strokeWidth="2.5">
              <title>{`${p.label}: ${p.score} (${formatDate(p.date)})`}</title>
            </circle>
          ) : (
            <rect key={i} x={x(i) - 4.5} y={y(p.score) - 4.5} width="9" height="9" fill="var(--accent)">
              <title>{`${p.label}: ${p.score} (${formatDate(p.date)})`}</title>
            </rect>
          ),
        )}
        {points.length > 0 && (
          <>
            <text x={PAD.l} y={H - 8} fontSize="11" fill="var(--text-muted)">{formatDate(points[0].date)}</text>
            <text x={W - PAD.r} y={H - 8} fontSize="11" textAnchor="end" fill="var(--text-muted)">{formatDate(points.at(-1)!.date)}</text>
          </>
        )}
      </svg>
      <figcaption className="mt-3 flex gap-5 text-xs text-muted">
        <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full border-2 border-primary" aria-hidden /> Interview</span>
        <span className="inline-flex items-center gap-1.5"><span className="size-2.5 bg-accent" aria-hidden /> MCQ test</span>
      </figcaption>
      {/* Tables ignore the 1px "sr-only" width, so the wrapper div does the hiding. */}
      <div className="sr-only">
      <table>
        <caption>Scores over time</caption>
        <thead><tr><th>Date</th><th>Type</th><th>Name</th><th>Score</th></tr></thead>
        <tbody>
          {points.map((p, i) => (
            <tr key={i}><td>{formatDate(p.date)}</td><td>{p.kind}</td><td>{p.label}</td><td>{p.score}</td></tr>
          ))}
        </tbody>
      </table>
      </div>
    </figure>
  );
}
