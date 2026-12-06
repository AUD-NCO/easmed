import { formatShortDate } from "@/lib/format";

// Nightly usage bars with the 4-hour compliance line.
// Solid bar = 4h or more, outlined bar = under 4h, tick on baseline = no use.
export default function UsageChart({ nights, height = 180 }) {
  if (!nights?.length) return <p className="empty">No therapy data yet.</p>;

  const W = 800, H = height, padL = 28, padB = 22, padT = 8;
  const maxH = 10;
  const innerW = W - padL, innerH = H - padB - padT;
  const step = innerW / nights.length;
  const bw = Math.max(4, step * 0.62);
  const y = (h) => padT + innerH - (h / maxH) * innerH;
  const labelEvery = Math.ceil(nights.length / 8);

  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Nightly CPAP usage in hours">
      {[0, 4, 8].map((t) => (
        <g key={t}>
          <line x1={padL} x2={W} y1={y(t)} y2={y(t)} stroke={t === 4 ? "#0a0a0a" : "#e5e5e5"} strokeDasharray={t === 4 ? "4 4" : undefined} />
          <text x={padL - 6} y={y(t) + 4} fontSize="11" textAnchor="end" fill="#737373">{t}h</text>
        </g>
      ))}
      {nights.map((n, i) => {
        const x = padL + i * step + (step - bw) / 2;
        const ok = n.hours >= 4;
        return (
          <g key={n.date}>
            <title>{`${formatShortDate(n.date)}: ${n.hours}h${n.ahi != null ? `, AHI ${n.ahi}` : ""}`}</title>
            {n.hours > 0 ? (
              <rect x={x} y={y(n.hours)} width={bw} height={y(0) - y(n.hours)} rx="1.5"
                fill={ok ? "#0a0a0a" : "#ffffff"} stroke="#0a0a0a" strokeWidth="1" />
            ) : (
              <line x1={x} x2={x + bw} y1={y(0) - 1} y2={y(0) - 1} stroke="#737373" strokeWidth="2" />
            )}
            {i % labelEvery === 0 && (
              <text x={x + bw / 2} y={H - 6} fontSize="11" textAnchor="middle" fill="#737373">{formatShortDate(n.date)}</text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
