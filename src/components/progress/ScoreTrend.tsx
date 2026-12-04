import { MIN_TREND_SAMPLES } from "@/domain/insights";
import s from "./progress.module.css";

/**
 * 추세 선 그래프 (SVG). 표본이 부족하면 추세를 그리지 않고 안내만 한다.
 */
export function ScoreTrend({
  points,
  unit,
  caption,
  min,
  max,
}: {
  points: { label: string; value: number }[];
  unit: string;
  caption: string;
  min?: number;
  max?: number;
}) {
  if (points.length < MIN_TREND_SAMPLES) {
    return (
      <p className={s.insufficient} role="status">
        기록이 {MIN_TREND_SAMPLES}일 이상 쌓이면 추세를 보여 드려요. (현재 {points.length}일)
      </p>
    );
  }
  const W = 560;
  const H = 180;
  const P = 28;
  const lo = min ?? Math.min(...points.map((p) => p.value));
  const hi = max ?? Math.max(...points.map((p) => p.value));
  const span = hi - lo || 1;
  const x = (i: number) => P + (i * (W - P * 2)) / (points.length - 1);
  const y = (v: number) => H - P - ((v - lo) / span) * (H - P * 2);
  const d = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join(" ");
  return (
    <figure className={s.chart}>
      <svg viewBox={`0 0 ${W} ${H}`} className={s.line} role="img" aria-label={`${caption}: ${points.map((p) => `${p.label} ${p.value}${unit}`).join(", ")}`}>
        <line x1={P} x2={W - P} y1={H - P} y2={H - P} className={s.axis} />
        <path d={d} className={s.path} />
        {points.map((p, i) => (
          <g key={i}>
            <circle cx={x(i)} cy={y(p.value)} r={4} className={s.dot} />
            <text x={x(i)} y={y(p.value) - 10} textAnchor="middle" className={s.pointLabel}>
              {p.value}
            </text>
            <text x={x(i)} y={H - 8} textAnchor="middle" className={s.axisLabel}>
              {p.label}
            </text>
          </g>
        ))}
      </svg>
      <figcaption className={s.caption}>{caption}</figcaption>
    </figure>
  );
}
