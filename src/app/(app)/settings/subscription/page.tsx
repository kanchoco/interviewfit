import type { Metadata } from "next";
import { Card, PageBanner, Pill } from "@/components/app/ui";
import a from "@/components/app/app.module.css";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { routes } from "@/config/routes";
import { plans } from "@/content/pricing";
import s from "@/components/settings/settings.module.css";

export const metadata: Metadata = { title: "구독 관리" };

/** 결제는 연동 전. 현재 상태를 있는 그대로 보여주고, 결제·해지 동작은 제공하지 않는다 */
export default function SubscriptionPage() {
  const monthly = plans.find((p) => p.id === "monthly")!;
  return (
    <>
      <PageBanner compact title="구독 관리" description="구독 상태와 이용 옵션을 확인해요." />
      <div className={a.stack} style={{ maxWidth: 880 }}>
        <Card title="내 구독 현황" icon="calendar" id="status">
          <dl className={s.kv}>
            <div>
              <dt>현재 상태</dt>
              <dd>
                <Pill tone="neutral">구독 없음</Pill>
              </dd>
            </div>
            <div>
              <dt>결제 수단</dt>
              <dd>등록된 결제 수단 없음</dd>
            </div>
            <div>
              <dt>다음 결제 예정일</dt>
              <dd>—</dd>
            </div>
          </dl>
          <p className={s.desc} style={{ marginTop: 12 }}>
            결제 기능은 아직 열리지 않았어요. 자동 결제는 일어나지 않아요. 구독 시작·일시정지·해지·환불 정책은 결제 오픈 전에 이용약관과 함께 안내해 드릴게요.
          </p>
        </Card>

        <Card title={monthly.name} icon="sparkles" id="monthly" actions={<Pill tone="planned">결제 오픈 예정</Pill>}>
          <div className={s.plan}>
            <p className={s.price}>{monthly.price?.label}</p>
            <ul className={s.features}>
              {monthly.features?.map((f) => (
                <li key={f.title}>
                  <Icon name="check" size={16} strokeWidth={2.2} />
                  <span>
                    <b>{f.title}</b> ({f.detail})
                  </span>
                </li>
              ))}
            </ul>
            <p className={s.desc}>이용 한도는 확정 후 안내해 드릴게요.</p>
            <div>
              <Button disabled aria-describedby="pay-note">
                구독 시작 (결제 오픈 예정)
              </Button>
              <p id="pay-note" className={s.desc} style={{ marginTop: 6 }}>
                결제가 연동되면 이곳에서 구독을 시작할 수 있어요.
              </p>
            </div>
          </div>
        </Card>

        <div className={s.options}>
          <div className={s.option}>
            <b>무료 체험</b>
            <Pill tone="planned">제공 예정</Pill>
            <p className={s.desc}>체험 횟수와 범위는 확정 후 안내해 드릴게요.</p>
          </div>
          <div className={s.option}>
            <b>전문가 코칭</b>
            <Pill tone="planned">제공 예정</Pill>
            <p className={s.desc}>가격과 이용 횟수는 아직 정해지지 않았어요.</p>
          </div>
        </div>

        <ButtonLink href={routes.pricing} variant="secondary" icon="arrow-right">
          요금제 안내 보기
        </ButtonLink>
      </div>
    </>
  );
}
