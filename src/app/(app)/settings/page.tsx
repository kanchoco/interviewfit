import type { Metadata } from "next";
import { PageBanner } from "@/components/app/ui";
import { ButtonLink } from "@/components/ui/Button";
import { SettingsPanel } from "@/components/settings/SettingsPanel";
import { TargetAirlineForm } from "@/components/settings/TargetAirlineForm";
import { getAirline } from "@/config/airlines";
import { hasConsent } from "@/lib/consent";
import { consentPurposes } from "@/lib/db/types";
import { getAuthStore } from "@/lib/auth/store";
import { requirePageViewer } from "@/lib/viewer";
import s from "@/components/settings/settings.module.css";

export const metadata: Metadata = { title: "설정" };

export default async function SettingsPage() {
  const v = await requirePageViewer();
  const [profile, consents, accountConsents] = await Promise.all([
    v.repo.getProfile(v.dataUserId),
    v.repo.listConsents(v.dataUserId),
    getAuthStore()?.listAccountConsents(v.user.id) ?? Promise.resolve([]),
  ]);
  const marketing = accountConsents.find((c) => c.purpose === "marketing")?.agreed ?? false;
  const joined = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", dateStyle: "long" }).format(new Date(v.user.createdAt));
  const target = getAirline(profile?.targetAirlineId);
  return (
    <>
      <PageBanner compact title="설정" description="프로필, 목표 항공사, 동의와 데이터를 관리해요." />
      <div className={s.sections}>
        <section className={s.section} aria-labelledby="sec-target">
          <h2 id="sec-target">목표 항공사</h2>
          <p className={s.desc}>현재: {target ? target.name : "선택 안 함"}</p>
          <TargetAirlineForm current={profile?.targetAirlineId ?? null} />
        </section>
        <SettingsPanel
          displayName={profile?.displayName ?? null}
          consents={Object.fromEntries(consentPurposes.map((p) => [p, hasConsent(consents, p)]))}
          marketing={marketing}
        />
        <section className={s.section} aria-labelledby="sec-notifications">
          <h2 id="sec-notifications">알림</h2>
          <p className={s.desc}>면접 피드백, 주간 학습 리포트, 반복 훈련 추천, 공지 알림을 받을지 정해요.</p>
          <ButtonLink href="/settings/notifications" variant="secondary" size="sm" icon="arrow-right">
            알림 설정
          </ButtonLink>
        </section>
        <section className={s.section} aria-labelledby="sec-account">
          <h2 id="sec-account">계정</h2>
          <dl className={s.kv}>
            <div>
              <dt>아이디</dt>
              <dd>{v.user.username}</dd>
            </div>
            <div>
              <dt>이메일</dt>
              <dd>
                {v.user.email} {v.user.emailVerified ? "(확인됨)" : "(이메일 확인 기능 준비 중)"}
              </dd>
            </div>
            <div>
              <dt>가입일</dt>
              <dd>{joined}</dd>
            </div>
          </dl>
          <p className={s.desc}>비밀번호 변경·재설정은 이메일 발송 기능이 연결된 뒤 제공돼요.</p>
        </section>
      </div>
    </>
  );
}
