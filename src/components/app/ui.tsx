import Image from "next/image";
import type { ReactNode } from "react";
import { Icon, type IconName } from "@/components/ui/Icon";
import s from "./app.module.css";

/** 페이지 상단 배너 (hero.webp 재사용) */
export function PageBanner({
  title,
  description,
  actions,
  aside,
  compact,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  aside?: ReactNode;
  compact?: boolean;
}) {
  return (
    <section className={`${s.banner} ${compact ? s.bannerCompact : ""}`} aria-labelledby="page-title">
      <div className={s.bannerBg} aria-hidden="true">
        <Image src="/assets/backgrounds/hero.webp" alt="" fill sizes="(min-width: 1024px) 1100px, 100vw" priority className={s.bannerImg} />
      </div>
      <div className={s.bannerCopy}>
        <h1 id="page-title" className={s.bannerTitle}>
          {title}
        </h1>
        {description ? <p className={s.bannerDesc}>{description}</p> : null}
        {actions ? <div className={s.bannerActions}>{actions}</div> : null}
      </div>
      {aside ? <div className={s.bannerAside}>{aside}</div> : null}
    </section>
  );
}

export function Card({ title, icon, actions, children, className, id }: { title?: ReactNode; icon?: IconName; actions?: ReactNode; children: ReactNode; className?: string; id?: string }) {
  return (
    <section className={`${s.card} ${className ?? ""}`} aria-labelledby={title && id ? `${id}-title` : undefined}>
      {title ? (
        <div className={s.cardHead}>
          <h2 id={id ? `${id}-title` : undefined} className={s.cardTitle}>
            {icon ? <Icon name={icon} size={19} className={s.cardIcon} /> : null}
            {title}
          </h2>
          {actions}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export function MetricCard({
  icon,
  label,
  value,
  sub,
  badge,
  note,
}: {
  icon: IconName;
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  badge?: ReactNode;
  note?: ReactNode;
}) {
  return (
    <div className={s.metric}>
      <div className={s.metricHead}>
        <span className={s.metricIcon} aria-hidden="true">
          <Icon name={icon} size={22} />
        </span>
        <span className={s.metricLabel}>{label}</span>
        {badge ? <span className={s.metricBadge}>{badge}</span> : null}
      </div>
      <p className={s.metricValue}>{value}</p>
      {sub ? <p className={s.metricSub}>{sub}</p> : null}
      {note ? <p className={s.metricNote}>{note}</p> : null}
    </div>
  );
}

export function EmptyState({ icon = "file", title, description, action }: { icon?: IconName; title: string; description?: string; action?: ReactNode }) {
  return (
    <div className={s.empty}>
      <span className={s.emptyIcon} aria-hidden="true">
        <Icon name={icon} size={26} />
      </span>
      <p className={s.emptyTitle}>{title}</p>
      {description ? <p className={s.emptyDesc}>{description}</p> : null}
      {action ? <div className={s.emptyAction}>{action}</div> : null}
    </div>
  );
}

export function ErrorState({ title = "문제가 생겼어요.", description, action }: { title?: string; description?: string; action?: ReactNode }) {
  return (
    <div className={`${s.empty} ${s.error}`} role="alert">
      <span className={s.emptyIcon} aria-hidden="true">
        <Icon name="alert" size={26} />
      </span>
      <p className={s.emptyTitle}>{title}</p>
      {description ? <p className={s.emptyDesc}>{description}</p> : null}
      {action ? <div className={s.emptyAction}>{action}</div> : null}
    </div>
  );
}

/** 상태 배지: 색만으로 구분하지 않도록 항상 텍스트 포함 */
export function Pill({ tone = "neutral", children }: { tone?: "neutral" | "good" | "warn" | "bad" | "brand" | "planned"; children: ReactNode }) {
  return <span className={`${s.pill} ${s[`pill_${tone}`]}`}>{children}</span>;
}

/** 발표용 합성 샘플이 섞여 있음을 알리는 안내 (학습 기록과 구분) */
export function SampleNotice({ children }: { children?: ReactNode }) {
  return (
    <p className={s.sampleNotice} role="note">
      <Icon name="alert-circle" size={17} />
      <span>
        {children ?? "발표용 합성 샘플 기록이 포함되어 있어요. 실제 AI 평가나 전문가 평가가 아니며, 샘플에는 음성 파일이 없어요."}
      </span>
    </p>
  );
}
