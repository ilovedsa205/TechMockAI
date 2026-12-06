/**
 * Plain SVG charts drawn with the app tokens. Every chart ships with a table next to it,
 * so the numbers never depend on reading a picture.
 */

const clip = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);

export function RadarChart({ axes, label }: { axes: { label: string; value: number }[]; label: string }) {
  const count = axes.length;

  if (count < 3) {
    return null;
  }

  const cx = 230;
  const cy = 150;
  const radius = 100;
  const point = (index: number, value: number) => {
    const angle = -Math.PI / 2 + (index * 2 * Math.PI) / count;

    return [cx + Math.cos(angle) * radius * (value / 100), cy + Math.sin(angle) * radius * (value / 100)] as const;
  };
  const ring = (value: number) => axes.map((_, index) => point(index, value).join(",")).join(" ");
  const shape = axes.map((axis, index) => point(index, Math.min(Math.max(axis.value, 0), 100)).join(",")).join(" ");

  return (
    <svg viewBox="0 0 460 300" role="img" aria-label={label} className="h-auto w-full max-w-md">
      {[25, 50, 75, 100].map((value) => (
        <polygon key={value} points={ring(value)} fill="none" stroke="var(--border)" strokeWidth={1} />
      ))}
      {axes.map((axis, index) => {
        const [x, y] = point(index, 100);
        const [lx, ly] = point(index, 118);
        const anchor = lx < cx - 8 ? "end" : lx > cx + 8 ? "start" : "middle";

        return (
          <g key={axis.label}>
            <line x1={cx} y1={cy} x2={x} y2={y} stroke="var(--border)" strokeWidth={1} />
            <text x={lx} y={ly} textAnchor={anchor} dominantBaseline="middle" fontSize={12} fill="var(--muted-foreground)">
              {clip(axis.label, 18)}
            </text>
          </g>
        );
      })}
      <polygon points={shape} fill="var(--link)" fillOpacity={0.14} stroke="var(--link)" strokeWidth={2} strokeLinejoin="round" />
      {axes.map((axis, index) => {
        const [x, y] = point(index, Math.min(Math.max(axis.value, 0), 100));

        return <circle key={axis.label} cx={x} cy={y} r={3} fill="var(--link)" />;
      })}
    </svg>
  );
}

export function TrendChart({ points, label }: { points: { label: string; value: number }[]; label: string }) {
  if (points.length === 0) {
    return null;
  }

  const width = 560;
  const height = 200;
  const left = 32;
  const right = 12;
  const top = 12;
  const bottom = 28;
  const x = (index: number) => (points.length === 1 ? (left + width - right) / 2 : left + (index * (width - left - right)) / (points.length - 1));
  const y = (value: number) => top + (1 - Math.min(Math.max(value, 0), 100) / 100) * (height - top - bottom);
  const line = points.map((point, index) => `${x(index)},${y(point.value)}`).join(" ");

  return (
    <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label} className="h-auto w-full">
      {[0, 50, 100].map((tick) => (
        <g key={tick}>
          <line x1={left} x2={width - right} y1={y(tick)} y2={y(tick)} stroke="var(--border)" strokeWidth={1} />
          <text x={left - 6} y={y(tick)} textAnchor="end" dominantBaseline="middle" fontSize={11} fill="var(--muted-foreground)">
            {tick}
          </text>
        </g>
      ))}
      {points.length > 1 && <polyline points={line} fill="none" stroke="var(--link)" strokeWidth={2} strokeLinejoin="round" />}
      {points.map((point, index) => (
        <g key={`${point.label}-${index}`}>
          <circle cx={x(index)} cy={y(point.value)} r={3.5} fill="var(--link)" />
          <text x={x(index)} y={height - 8} textAnchor="middle" fontSize={11} fill="var(--muted-foreground)">
            {point.label}
          </text>
        </g>
      ))}
    </svg>
  );
}
