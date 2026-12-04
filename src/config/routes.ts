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
