/**
 * 링크 경로 중앙 관리.
 * 인증/결제 시스템이 붙으면 여기만 실제 경로로 바꾼다.
 */
export const routes = {
  home: "/",
  features: "/#features",
  howItWorks: "/how-it-works",
  pricing: "/pricing",
  login: "/login",
  signup: "/signup",
  terms: "/terms",
  privacy: "/privacy",
  forgotPassword: "/forgot-password",
  // 로그인 이후 앱
  dashboard: "/dashboard",
  interviewSetup: "/interview/setup",
  reports: "/reports",
  experiences: "/experiences",
  practice: "/practice",
  progress: "/progress",
  settings: "/settings",
  subscription: "/settings/subscription",
} as const;

export type RouteKey = keyof typeof routes;

export type NavLink = { label: string; href: string };

export const primaryNav: NavLink[] = [
  { label: "서비스 소개", href: routes.home },
  { label: "이용 방법", href: routes.howItWorks },
  { label: "요금제", href: routes.pricing },
];

export const footerNav: NavLink[] = [
  ...primaryNav,
  { label: "이용약관", href: routes.terms },
  { label: "개인정보처리방침", href: routes.privacy },
];

export type AppNavItem = NavLink & { icon: "home" | "mic" | "file" | "folder" | "target" | "chart" | "settings" | "calendar"; match: string[] };

export const appNav: AppNavItem[] = [
  { label: "홈", href: routes.dashboard, icon: "home", match: ["/dashboard"] },
  { label: "모의면접", href: routes.interviewSetup, icon: "mic", match: ["/interview"] },
  { label: "피드백 리포트", href: routes.reports, icon: "file", match: ["/reports"] },
  { label: "경험 카드", href: routes.experiences, icon: "folder", match: ["/experiences"] },
  { label: "반복 훈련", href: routes.practice, icon: "target", match: ["/practice"] },
  { label: "성장 리포트", href: routes.progress, icon: "chart", match: ["/progress"] },
];

export const appSecondaryNav: AppNavItem[] = [
  { label: "설정", href: routes.settings, icon: "settings", match: ["/settings"] },
  { label: "구독 관리", href: routes.subscription, icon: "calendar", match: ["/settings/subscription"] },
];

/** 가장 구체적인(긴) match가 이기도록 현재 메뉴 판정 */
export function activeAppHref(pathname: string): string | null {
  let best: { href: string; len: number } | null = null;
  for (const item of [...appNav, ...appSecondaryNav]) {
    for (const m of item.match) {
      if ((pathname === m || pathname.startsWith(m + "/")) && (!best || m.length > best.len)) best = { href: item.href, len: m.length };
    }
  }
  return best?.href ?? null;
}

/** 로그인 후 돌아갈 경로는 앱 내부 경로만 허용 */
export function safeNextPath(next: string | null | undefined): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.includes("\\") || next.startsWith("/api")) return routes.dashboard;
  return next;
}
