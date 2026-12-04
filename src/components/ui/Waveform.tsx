/**
 * 정적인 장식용 파형. 실제 음성 입력과 무관하며 항상 같은 모양으로 렌더링된다.
 * (SSR/CSR 불일치를 막기 위해 Math.random 대신 고정 수식 사용)
 */
function bars(count: number, seed: number): number[] {
  return Array.from({ length: count }, (_, i) => {
    const v =
      Math.abs(Math.sin(i * 0.9 + seed)) * 0.55 +
      Math.abs(Math.sin(i * 0.37 + seed * 2)) * 0.35 +
      0.1;
    return Math.round(Math.min(1, v) * 100) / 100;
  });
}

type WaveformProps = {
  count?: number;
  seed?: number;
  /** 0~1, 재생된 구간 비율. 이후 구간은 옅게 표시 */
  progress?: number;
  height?: number;
  className?: string;
};

export function Waveform({ count = 36, seed = 1, progress = 0.6, height = 28, className }: WaveformProps) {
  const values = bars(count, seed);
  const gap = 2;
  const barW = 2.4;
  const width = count * (barW + gap);
  const played = Math.round(count * progress);

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      className={className}
      aria-hidden="true"
      focusable="false"
      preserveAspectRatio="none"
    >
      {values.map((v, i) => {
        const h = Math.max(3, v * height);
        return (
          <rect
            key={i}
            x={i * (barW + gap)}
            y={(height - h) / 2}
            width={barW}
            height={h}
            rx={barW / 2}
            fill={i < played ? "var(--brand)" : "#B8C8E6"}
          />
        );
      })}
    </svg>
  );
}
