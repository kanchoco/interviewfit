import type { Metadata } from "next";
import { PageBanner } from "@/components/app/ui";
import { SettingsPanel } from "@/components/settings/SettingsPanel";
import { TargetAirlineForm } from "@/components/settings/TargetAirlineForm";
import { getAirline } from "@/config/airlines";
import { hasConsent } from "@/lib/consent";
import { consentPurposes } from "@/lib/db/types";
import { requirePageViewer } from "@/lib/viewer";
import s from "@/components/settings/settings.module.css";

export const metadata: Metadata = { title: "설정" };

export default async function SettingsPage() {
  const v = await requirePageViewer();
  const [profile, consents] = await Promise.all([v.repo.getProfile(v.dataUserId), v.repo.listConsents(v.dataUserId)]);
  const target = getAirline(profile?.targetAirlineId);
  return (
    <>
      <PageBanner compact title="설정" description="프로필, 목표 항공사, 동의와 데이터를 관리해요." />
      <div className={s.sections}>
        <section className={s.section} aria-labelledby="sec-target">
          <h2 id="sec-target">목표 항공사</h2>
          <p className={s.desc}>현재: {target ? target.name : "선택 안 함"}</p>
          <TargetAirlineForm current={profile?.targetAirlineId ?? null} disabled={v.demo} />
        </section>
        <SettingsPanel
          displayName={profile?.displayName ?? null}
          consents={Object.fromEntries(consentPurposes.map((p) => [p, hasConsent(consents, p)]))}
          demo={v.demo}
        />
        <section className={s.section} aria-labelledby="sec-account">
          <h2 id="sec-account">계정</h2>
          <p className={s.desc}>
            {v.user.source === "test"
              ? "테스트 계정으로 이용 중이에요. 회원가입은 준비 중이에요."
              : "개발 환경의 로컬 계정이에요. 실제 회원가입·로그인은 아직 연결되지 않았어요."}
          </p>
        </section>
      </div>
    </>
  );
}
