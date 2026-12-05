import { formatDuration } from "@/domain/metrics";
import s from "./progress.module.css";

/** 기간별 누적 인터뷰 시간 막대 (CSS). 같은 데이터를 표로도 제공 */
export function WeeklyDurationChart({ points, caption }: { points: { label: string; ms: number }[]; caption: string }) {
  const max = Math.max(...points.map((p) => p.ms), 1);
  // 막대가 많으면 라벨을 듬성듬성 (첫·마지막은 항상)
  const every = points.length > 14 ? Math.ceil(points.length / 7) : 1;
  const showLabel = (i: number) => i === points.length - 1 || i % every === 0;
  return (
    <figure className={s.chart}>
      <div className={s.bars} aria-hidden="true">
        {points.map((p, i) => (
          <div key={i} className={s.barCol} title={`${p.label}: ${formatDuration(p.ms)}`}>
            <span className={s.barVal}>{p.ms > 0 ? formatDuration(p.ms) : ""}</span>
            <span className={s.bar} style={{ height: `${(p.ms / max) * 100}%` }} />
            <span className={s.barLabel}>{showLabel(i) ? p.label : "\u00a0"}</span>
          </div>
        ))}
      </div>
      <figcaption className={s.caption}>{caption}</figcaption>
      <table className="sr-only">
        <caption>{caption}</caption>
        <thead>
          <tr>
            <th scope="col">기간</th>
            <th scope="col">누적 시간</th>
          </tr>
        </thead>
        <tbody>
          {points.map((p, i) => (
            <tr key={i}>
              <td>{p.label}</td>
              <td>{formatDuration(p.ms)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
