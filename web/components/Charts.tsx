export function HourlyBars({ series, hours = 72 }: { series: { t: number; launches: number; migrations: number }[]; hours?: number }) {
  const s = series.slice(-hours);
  const W = 960, H = 180, P = 28, bw = (W - P * 2) / Math.max(1, s.length);
  const max = Math.max(1, ...s.map((x) => x.launches));
  const mmax = Math.max(1, ...s.map((x) => x.migrations));
  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Launches and migrations per hour">
      {s.map((x, i) => {
        const h = ((H - P * 2) * x.launches) / max; const mh = ((H - P * 2) * x.migrations) / mmax;
        return (
          <g key={x.t}>
            <rect className="bar-l" x={P + i * bw + 1} y={H - P - h} width={Math.max(1, bw - 2)} height={h} />
            <rect className="bar-m" x={P + i * bw + 1} y={H - P - mh * 0.35} width={Math.max(1, bw - 2)} height={mh * 0.35} opacity={0.9} />
          </g>
        );
      })}
      <text className="axis" x={P} y={H - 8}>{s[0] ? new Date(s[0].t * 1000).toISOString().slice(5, 16).replace("T", " ") : ""}</text>
      <text className="axis" x={W - P} y={H - 8} textAnchor="end">now (UTC)</text>
      <text className="axis" x={P} y={16}>{max} launches/h peak</text>
      <text className="axis" x={W - P} y={16} textAnchor="end" fill="var(--amber)">migrations (scaled)</text>
    </svg>
  );
}
export function Hist({ rows, order }: { rows: { b: string; n: number }[]; order?: string[] }) {
  const sorted = order ? order.map((b) => rows.find((r) => r.b === b) ?? { b, n: 0 }) : rows;
  const max = Math.max(1, ...sorted.map((r) => r.n));
  return <div className="hist">{sorted.map((r) => <div key={r.b}><i style={{ height: `${(100 * r.n) / max}%` }} /><b>{r.n.toLocaleString("en-US")}</b><small>{r.b}</small></div>)}</div>;
}
export function DailyBars({ rows }: { rows: { d: number; launches: number; migrated: number }[] }) {
  const W = 960, H = 200, P = 28, bw = (W - P * 2) / Math.max(1, rows.length);
  const max = Math.max(1, ...rows.map((x) => x.launches));
  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Launches per day with migrated share">
      {rows.map((x, i) => {
        const h = ((H - P * 2) * x.launches) / max; const mh = ((H - P * 2) * x.migrated) / max;
        return (<g key={x.d}><rect className="bar-l" x={P + i * bw + 2} y={H - P - h} width={Math.max(1, bw - 4)} height={h} opacity={0.5} /><rect className="bar-m" x={P + i * bw + 2} y={H - P - mh} width={Math.max(1, bw - 4)} height={mh} /><text className="axis" x={P + i * bw + bw / 2} y={H - 8} textAnchor="middle">{new Date(x.d * 1000).toISOString().slice(5, 10)}</text></g>);
      })}
      <text className="axis" x={P} y={16}>{max.toLocaleString("en-US")} launches/day peak · amber = migrated</text>
    </svg>
  );
}
