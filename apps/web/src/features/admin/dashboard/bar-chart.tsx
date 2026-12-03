export type Bar = { label: string; value: number };

const WIDTH = 720;
const HEIGHT = 200;
const LEFT = 36;
const BOTTOM = 24;
const TOP = 8;

/** Round the largest value up to a tidy axis maximum (1, 2, 5 times a power of ten). */
function niceMax(value: number): number {
  if (value <= 4) return Math.max(value, 1);
  const power = 10 ** Math.floor(Math.log10(value));
  const step = [1, 2, 5, 10].find((candidate) => candidate * power >= value) ?? 10;
  return step * power;
}

/**
 * Plain SVG column chart drawn with currentColor and theme tokens only.
 * It is decorative support for the table that always accompanies it, so it carries a text summary.
 */
export function BarChart({ bars, summary }: { bars: Bar[]; summary: string }) {
  const top = niceMax(Math.max(...bars.map((bar) => bar.value), 0));
  const plotWidth = WIDTH - LEFT - 8;
  const plotHeight = HEIGHT - BOTTOM - TOP;
  const slot = plotWidth / bars.length;
  const barWidth = Math.max(1, Math.min(32, slot * 0.7));
  const labelEvery = Math.max(1, Math.ceil(bars.length / 8));
  const ticks = [0, top / 2, top].filter((tick, index, all) => all.indexOf(tick) === index);

  return (
    <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={summary} className="h-auto w-full text-muted-foreground">
      {ticks.map((tick) => {
        const y = TOP + plotHeight - (tick / top) * plotHeight;
        return (
          <g key={tick}>
            <line x1={LEFT} x2={WIDTH - 8} y1={y} y2={y} stroke="currentColor" strokeOpacity={tick === 0 ? 0.6 : 0.25} />
            <text x={LEFT - 6} y={y + 4} textAnchor="end" fontSize="11" fill="currentColor" className="num">
              {Number.isInteger(tick) ? tick : tick.toFixed(1)}
            </text>
          </g>
        );
      })}
      {bars.map((bar, index) => {
        const height = (bar.value / top) * plotHeight;
        const x = LEFT + index * slot + (slot - barWidth) / 2;
        return (
          <g key={`${bar.label}-${index}`}>
            <rect x={x} y={TOP + plotHeight - height} width={barWidth} height={height} className="text-chart-1" fill="currentColor">
              <title>{`${bar.label}: ${bar.value}`}</title>
            </rect>
            {index % labelEvery === 0 && (
              <text x={x + barWidth / 2} y={HEIGHT - 6} textAnchor="middle" fontSize="11" fill="currentColor" className="num">
                {bar.label}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
