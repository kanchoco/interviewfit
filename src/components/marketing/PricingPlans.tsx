import { ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { availabilityLabel, featureAvailability } from "@/config/featureAvailability";
import { routes } from "@/config/routes";
import { moreOptions, type Plan } from "@/content/pricing";
import styles from "./PricingPlans.module.css";

function StatusBadge({ plan }: { plan: Plan }) {
  const state = featureAvailability[plan.availability];
  if (state === "available") return null;
  return <span className={styles.badge}>{availabilityLabel[state]}</span>;
}

function PlanCard({ plan }: { plan: Plan }) {
  const titleId = `plan-${plan.id}-title`;
  const payReady = featureAvailability[plan.availability] === "available";

  return (
    <li className={`${styles.card} ${plan.highlight ? styles.highlight : styles.plain}`}>
      <article aria-labelledby={titleId} className={styles.cardInner}>
        {plan.ribbon ? <span className={styles.ribbon}>{plan.ribbon}</span> : null}

        <div className={styles.head}>
          {plan.icon ? <Icon name={plan.icon} size={34} strokeWidth={1.5} className={styles.icon} /> : null}
          <h3 id={titleId} className={styles.name}>
            {plan.name}
          </h3>
          <StatusBadge plan={plan} />
        </div>

        {plan.price ? (
          <p className={styles.price}>
            <strong>{plan.price.label}</strong>
            <span className={styles.priceNote}>{plan.price.note}</span>
          </p>
        ) : null}

        <p className={styles.desc}>{plan.description}</p>

        {plan.features ? (
          <ul className={styles.features} aria-label={`${plan.name} 포함 예정 기능`}>
            {plan.features.map((f) => (
              <li key={f.title}>
                <Icon name="check" size={16} strokeWidth={2.2} className={styles.check} />
                <span>
                  <b>{f.title}</b> ({f.detail})
                </span>
              </li>
            ))}
          </ul>
        ) : null}

        {plan.highlight ? (
          <div className={styles.cta}>
            {/* 결제 미연동: 구독 결제 버튼 대신 실제 가입 경로로 안내 */}
            <ButtonLink href={routes.signup} icon="arrow-right" className={styles.ctaButton}>
              무료로 시작하기
            </ButtonLink>
            {!payReady && plan.statusNote ? <p className={styles.statusNote}>{plan.statusNote}</p> : null}
          </div>
        ) : null}
      </article>
    </li>
  );
}

export function PricingPlans({ plans }: { plans: Plan[] }) {
  return (
    <>
      <ul className={styles.grid}>
        {plans.map((p) => (
          <PlanCard key={p.id} plan={p} />
        ))}
      </ul>

      <aside className={styles.options} aria-labelledby="more-options-title">
        <span className={styles.optionsIcon} aria-hidden="true">
          <Icon name="infinity" size={26} />
        </span>
        <div className={styles.optionsCopy}>
          <h3 id="more-options-title" className={styles.optionsTitle}>
            {moreOptions.title}
          </h3>
          <p className={styles.optionsDesc}>{moreOptions.description}</p>
          <p className={styles.optionsFoot}>{moreOptions.footnote}</p>
        </div>
        <ul className={styles.optionsItems}>
          {moreOptions.items.map((it) => (
            <li key={it.label}>
              <Icon name={it.icon} size={18} className={styles.optionIcon} />
              {it.label}
              {featureAvailability[it.availability] !== "available" ? (
                <span className={styles.optionState}>준비 중</span>
              ) : null}
            </li>
          ))}
        </ul>
      </aside>
    </>
  );
}
