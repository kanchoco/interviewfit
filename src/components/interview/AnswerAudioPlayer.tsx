"use client";

import { useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import s from "./interview.module.css";

/** 녹음 다시 듣기 (기본 audio 컨트롤 사용: 키보드·스크린리더 지원) */
export function AnswerAudioPlayer({ src, label = "내 답변 다시 듣기" }: { src: string; label?: string }) {
  const ref = useRef<HTMLAudioElement>(null);
  const [error, setError] = useState(false);
  return (
    <div className={s.player}>
      <Icon name="headphones" size={18} />
      <audio ref={ref} src={src} controls preload="metadata" aria-label={label} onError={() => setError(true)} />
      {error ? <span className={s.errText}>이 브라우저에서 재생할 수 없는 형식이에요.</span> : null}
    </div>
  );
}
