import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Card, PageBanner, Pill } from "@/components/app/ui";
import a from "@/components/app/app.module.css";
import { NotificationPreferences } from "@/components/notifications/NotificationPreferences";
import s from "@/components/notifications/notifications.module.css";
import { getNotificationStore } from "@/lib/notifications/store";
import { requirePageViewer } from "@/lib/viewer";

export const metadata: Metadata = { title: "알림 설정" };

export default async function NotificationSettingsPage() {
  const v = await requirePageViewer();
  const store = getNotificationStore();
  if (!store) notFound();
  const prefs = await store.getPreferences(v.user.id);
  return (
    <>
      <PageBanner compact title="알림 설정" description="받고 싶은 알림을 골라요. 설정은 이후 알림부터 적용돼요." />
      <div className={a.stack} style={{ maxWidth: 880 }}>
        <Card title="앱 내 알림" icon="settings" id="in-app">
          <NotificationPreferences initial={prefs} />
        </Card>
        <Card title="계정 보안 알림" icon="settings" id="security">
          <ul className={s.prefList}>
            <li className={s.prefRow}>
              <span className={s.prefText}>
                <b>로그인 시도 제한 안내 (끌 수 없음)</b>
                <small>비밀번호가 틀린 로그인 시도가 반복되어 로그인이 잠시 제한되면 알려 드려요. 계정 보호를 위해 항상 받아요.</small>
              </span>
              <Pill tone="good">항상 받음</Pill>
            </li>
          </ul>
        </Card>
        <Card title="받는 방법" icon="settings" id="channels">
          <ul className={s.prefList}>
            <li className={s.prefRow}>
              <span className={s.prefText}>
                <b>앱 안에서 받기</b>
                <small>헤더 알림과 알림함에 표시돼요. 화면을 보고 있을 때 30초마다, 창으로 돌아올 때 새 알림을 확인해요.</small>
              </span>
              <Pill tone="good">사용 중</Pill>
            </li>
            <li className={s.prefRow}>
              <span className={s.prefText}>
                <b>이메일</b>
                <small>메일 발송 기능이 아직 연결되지 않았어요.</small>
              </span>
              <Pill tone="planned">제공 예정</Pill>
            </li>
            <li className={s.prefRow}>
              <span className={s.prefText}>
                <b>웹 푸시</b>
                <small>브라우저 푸시 알림은 아직 지원하지 않아요.</small>
              </span>
              <Pill tone="planned">제공 예정</Pill>
            </li>
          </ul>
        </Card>
      </div>
    </>
  );
}
