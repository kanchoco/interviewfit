import Image from "next/image";
import { BrandMark } from "@/components/ui/Brand";
import { Icon, type IconName } from "@/components/ui/Icon";
import { Waveform } from "@/components/ui/Waveform";
import { AnswerReport } from "./AnswerReport";
import styles from "./LaptopInterviewPreview.module.css";

const sidebar: { icon: IconName; label: string; active?: boolean }[] = [
  { icon: "home", label: "홈" },
  { icon: "mic", label: "면접 연습", active: true },
  { icon: "folder", label: "나의 경험" },
  { icon: "chart", label: "분석 리포트" },
  { icon: "plane", label: "항공사 정보" },
];

/**
 * 이용 방법 히어로의 노트북형 제품 미리보기.
 * 인물은 AI 생성 가상 이미지이며, 녹음·카메라는 동작하지 않는 정적 화면 예시다.
 */
export function LaptopInterviewPreview() {
  return (
    <figure className={styles.stage} aria-label="가상의 면접 화면 예시 (AI 생성 이미지 포함)">
      <span className={styles.badge}>화면 예시 · AI 생성 이미지</span>

      <div className={styles.laptop}>
        <div className={styles.screen}>
          <div className={styles.display}>
            <div className={styles.appBar}>
              <span className={styles.brand}>
                <BrandMark size={15} />
                InterviewFit
              </span>
              <span className={styles.appIcons} aria-hidden="true">
                <Icon name="clock" size={14} />
                <Icon name="user" size={14} />
              </span>
            </div>

            <div className={styles.body}>
              <ul className={styles.sidebar} aria-label="앱 메뉴 예시">
                {sidebar.map((s) => (
                  <li key={s.label} className={s.active ? styles.sideActive : undefined}>
                    <Icon name={s.icon} size={13} />
                    {s.label}
                  </li>
                ))}
              </ul>

              <div className={styles.center}>
                <div className={styles.centerHead}>
                  <span className={styles.centerTitle}>실전 모의면접</span>
                  <span className={styles.chip}>
                    항공사별 질문 · 객실승무원
                    <Icon name="chevron-down" size={11} />
                  </span>
                </div>
                <div className={styles.video}>
                  <Image
                    src="/assets/previews/interview-avatar.webp"
                    alt="가상의 면접 화면 예시"
                    width={1000}
                    height={750}
                    sizes="(min-width: 1024px) 320px, 1px"
                    className={styles.avatar}
                  />
                  <p className={styles.question}>
                    고객과의 갈등 상황을 해결한 경험이 있다면, 구체적으로 말씀해 주세요.
                  </p>
                </div>
                <div className={styles.player}>
                  <Waveform count={22} seed={3} progress={0.4} height={18} className={styles.wave} />
                  <span className={styles.time}>
                    00:18 <span>/ 01:00</span>
                  </span>
                </div>
                <span className={styles.mic} aria-hidden="true">
                  <Icon name="mic" size={14} strokeWidth={2} />
                </span>
              </div>

              <AnswerReport
                className={styles.report}
                ringSize={58}
                footer={
                  <>
                    <p className={styles.keyTitle}>핵심 피드백</p>
                    <ul className={styles.keyList}>
                      <li>경험의 구체성이 부족해요.</li>
                      <li>고객 관점의 해결 과정이 더 드러나면 좋아요.</li>
                    </ul>
                  </>
                }
              />
            </div>
          </div>
        </div>
        <div className={styles.base} aria-hidden="true" />
      </div>
    </figure>
  );
}
