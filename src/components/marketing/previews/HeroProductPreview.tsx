import { BrandMark } from "@/components/ui/Brand";
import { Icon } from "@/components/ui/Icon";
import { Waveform } from "@/components/ui/Waveform";
import styles from "./HeroProductPreview.module.css";

/**
 * 히어로 제품 미리보기. 실제 녹음/분석 기능이 아니며 정적인 화면 예시다.
 * 점수는 실제 성과처럼 보이지 않도록 정성적 상태(양호/보완)로 표현한다.
 */
const report = [
  { label: "답변 구조", state: "양호", tone: "good", value: 0.8 },
  { label: "내용 적합성", state: "양호", tone: "good", value: 0.72 },
  { label: "전달력", state: "보완", tone: "warn", value: 0.56 },
] as const;

export function HeroProductPreview() {
  return (
    <figure className={styles.stage} aria-label="인터뷰핏 모의면접 및 답변 분석 화면 예시">
      <span className={styles.badge}>화면 예시</span>

      {/* 면접 질문 카드 */}
      <div className={styles.browser}>
        <div className={styles.chrome} aria-hidden="true">
          <span className={styles.dots}>
            <i />
            <i />
            <i />
          </span>
        </div>

        <div className={styles.app}>
          <div className={styles.appBar}>
            <span className={styles.appBrand}>
              <BrandMark size={16} className={styles.appMark} />
              InterviewFit
            </span>
            <Icon name="user" size={16} className={styles.appUser} />
          </div>

          <div className={styles.progressRow}>
            <span className={styles.progressLabel}>
              <Icon name="chat" size={13} />
              면접 진행 중
            </span>
            <span className={styles.progressCount}>1 / 5</span>
            <span className={styles.progressTrack}>
              <span style={{ width: "20%" }} />
            </span>
          </div>

          <div className={styles.appMain}>
          <p className={styles.question}>
            본인의 강점과 그 강점을 객실승무원으로서 어떻게 발휘할 수 있는지 말씀해 주세요.
          </p>

          <div className={styles.micWrap} aria-hidden="true">
            <span className={styles.mic}>
              <Icon name="mic" size={22} strokeWidth={2} />
            </span>
          </div>

          <div className={styles.waveRow}>
            <Waveform count={30} seed={2} progress={0.45} height={24} className={styles.wave} />
            <span className={styles.timer}>
              00:27 <span>/ 01:00</span>
            </span>
          </div>

          <span className={styles.donePill}>답변 완료</span>
          </div>
        </div>
      </div>

      {/* 답변 분석 카드 */}
      <div className={styles.report}>
        <p className={styles.reportTitle}>답변 분석 리포트</p>
        <div className={styles.reportMain}>
          <div className={styles.ring} aria-hidden="true">
            <svg viewBox="0 0 64 64" width="72" height="72">
              <circle cx="32" cy="32" r="26" fill="none" stroke="#E8F0FC" strokeWidth="7" />
              <circle
                cx="32"
                cy="32"
                r="26"
                fill="none"
                stroke="url(#ringGrad)"
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={`${2 * Math.PI * 26 * 0.7} ${2 * Math.PI * 26}`}
                transform="rotate(-90 32 32)"
              />
              <defs>
                <linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="#2469EF" />
                  <stop offset="1" stopColor="#1245AA" />
                </linearGradient>
              </defs>
            </svg>
            <span className={styles.ringText}>
              <small>종합</small>양호
            </span>
          </div>
          <ul className={styles.bars}>
            {report.map((r) => (
              <li key={r.label}>
                <span className={styles.barLabel}>{r.label}</span>
                <span className={`${styles.barState} ${r.tone === "warn" ? styles.warn : styles.good}`}>
                  {r.state}
                </span>
                <span className={styles.barTrack} aria-hidden="true">
                  <span style={{ width: `${r.value * 100}%` }} />
                </span>
              </li>
            ))}
          </ul>
        </div>
        <div className={styles.oneLine}>
          <p className={styles.oneLineTitle}>
            <Icon name="chat" size={14} />
            한줄 피드백
          </p>
          <p className={styles.oneLineText}>
            핵심은 잘 전달되었지만, 구체적인 경험과 결과를 보완하면 더욱 설득력 있는 답변이 됩니다.
          </p>
        </div>
      </div>
    </figure>
  );
}
