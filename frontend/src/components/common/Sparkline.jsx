const WIDTH = 120;
const HEIGHT = 32;
const PADDING = 3;

// A tiny line chart of 0-100 scores in chronological order.
export function Sparkline({ values, label }) {
  if (values.length === 0) return null;
  const step = values.length > 1 ? (WIDTH - PADDING * 2) / (values.length - 1) : 0;
  const points = values.map((value, index) => {
    const x = PADDING + index * step;
    const y = HEIGHT - PADDING - (value / 100) * (HEIGHT - PADDING * 2);
    return [x, y];
  });

  return (
    <svg width={WIDTH} height={HEIGHT} role="img" aria-label={label} className="text-track-ink">
      <polyline
        points={points.map(([x, y]) => `${x},${y}`).join(' ')}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {points.map(([x, y], index) => (
        <circle key={index} cx={x} cy={y} r="2.5" fill="currentColor" />
      ))}
    </svg>
  );
}
