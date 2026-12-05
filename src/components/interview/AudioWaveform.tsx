"use client";

import { useEffect, useRef } from "react";
import s from "./interview.module.css";

type Props = {
  /** 실제 마이크 스트림. 없으면 정적 placeholder */
  stream: MediaStream | null;
  /** false면 파형을 멈춘다 (일시정지 등) */
  active: boolean;
  bars?: number;
  label?: string;
};

/**
 * Web Audio AnalyserNode 기반 실시간 파형.
 * 녹음 전에는 가짜 실시간 데이터를 만들지 않고 낮은 고정 막대(placeholder)만 보여준다.
 */
export function AudioWaveform({ stream, active, bars = 36, label = "음성 입력 파형" }: Props) {
  const rects = useRef<(SVGRectElement | null)[]>([]);
  const H = 44;

  useEffect(() => {
    const setAll = (h: number) =>
      rects.current.forEach((r) => {
        if (!r) return;
        r.setAttribute("height", String(h));
        r.setAttribute("y", String((H - h) / 2));
      });
    if (!stream || !active) {
      if (!stream) setAll(4);
      return;
    }
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    const src = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 1024;
    analyser.smoothingTimeConstant = 0.6;
    src.connect(analyser);
    const data = new Uint8Array(analyser.fftSize);
    let raf = 0;
    const step = Math.floor(data.length / bars);
    const tick = () => {
      analyser.getByteTimeDomainData(data);
      for (let i = 0; i < bars; i++) {
        let peak = 0;
        for (let j = i * step; j < (i + 1) * step; j++) peak = Math.max(peak, Math.abs(data[j] - 128));
        const h = Math.max(4, Math.min(H, (peak / 128) * H * 2.2));
        const r = rects.current[i];
        if (r) {
          r.setAttribute("height", h.toFixed(1));
          r.setAttribute("y", ((H - h) / 2).toFixed(1));
        }
      }
      raf = requestAnimationFrame(tick);
    };
    if (ctx.state === "suspended") void ctx.resume();
    tick();
    return () => {
      cancelAnimationFrame(raf);
      src.disconnect();
      void ctx.close();
    };
  }, [stream, active, bars]);

  const w = bars * 6;
  return (
    <svg
      viewBox={`0 0 ${w} ${H}`}
      className={`${s.wave} ${stream ? "" : s.waveIdle}`}
      role="img"
      aria-label={stream ? `${label} (실시간)` : `${label} (녹음 전)`}
      preserveAspectRatio="none"
    >
      {Array.from({ length: bars }, (_, i) => (
        <rect
          key={i}
          ref={(el) => {
            rects.current[i] = el;
          }}
          x={i * 6 + 1}
          y={(H - 4) / 2}
          width={3}
          height={4}
          rx={1.5}
        />
      ))}
    </svg>
  );
}
