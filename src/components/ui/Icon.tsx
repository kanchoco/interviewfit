import type { ReactNode } from "react";
import { ChevronRight, House, RefreshCw, X } from "lucide-react";

/**
 * 제공된 아이콘 SVG(public/assets/icons/*.svg)의 path를 그대로 옮겨
 * currentColor로 색을 바꿀 수 있게 만든 인라인 아이콘.
 * 제공 세트에 없는 refresh, close, home, chevron-right만 lucide-react로 보충한다.
 */
const provided = {
  bot: (
    <>
      <rect x="4" y="7" width="16" height="13" rx="4" />
      <path d="M12 7V3 M9 3h6 M8 15h0 M16 15h0 M10 17h4" />
      <circle cx="8" cy="12" r=".7" />
      <circle cx="16" cy="12" r=".7" />
    </>
  ),
  menu: <path d="M4 6h16 M4 12h16 M4 18h16" />,
  chat: <path d="M21 11.5a9 9 0 0 1-9 9H4l2-4A9 9 0 1 1 21 11.5Z" />,
  pause: <path d="M9 5v14 M15 5v14" />,
  pen: <path d="m4 16 12-12 4 4L8 20l-5 1 1-5Z M13 7l4 4" />,
  user: (
    <>
      <circle cx="12" cy="7" r="4" />
      <path d="M4 21v-2a8 8 0 0 1 16 0v2" />
    </>
  ),
  folder: <path d="M3 6h7l2 3h9v11H3Z" />,
  shield: <path d="M12 3 3 7v5c0 5 5 8 9 10 4-2 9-5 9-10V7Z M8 12l3 3 5-6" />,
  mic: (
    <>
      <rect x="9" y="3" width="6" height="12" rx="3" />
      <path d="M5 11v1a7 7 0 0 0 14 0v-1 M12 19v3 M9 22h6" />
    </>
  ),
  infinity: <path d="M12 12c-3-5-5-6-7-4-3 3-2 8 2 8 3 0 5-4 5-4s3-4 5-4c4 0 5 5 2 8-2 2-4 1-7-4Z" />,
  chart: <path d="M4 3v17h17 M8 16v-4 M13 16V8 M18 16V5" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l4 2" />
    </>
  ),
  sparkles: <path d="m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5Z" />,
  layers: <path d="m12 3 9 5-9 5-9-5 9-5Z M3 12l9 5 9-5 M3 16l9 5 9-5" />,
  database: (
    <>
      <ellipse cx="12" cy="5" rx="8" ry="3" />
      <path d="M4 5v14c0 4 16 4 16 0V5 M4 12c0 4 16 4 16 0" />
    </>
  ),
  file: <path d="M6 3h8l4 4v14H6Z M14 3v5h4 M9 12h6 M9 16h6" />,
  "chevron-down": <path d="m6 9 6 6 6-6" />,
  "arrow-right": <path d="M4 12h15m-6-6 6 6-6 6" />,
  check: <path d="m5 12 4 4L19 6" />,
  plane: <path d="M17 21v-8l5-3V8l-5 1-4-7h-2l1 8-6 2-3-2-1 1 3 5 7-1 3 6z" />,
  building: (
    <path d="M3 21h18M5 21V8l7-5 7 5v13M9 21v-4h6v4M9 9h.01M15 9h.01M9 13h.01M15 13h.01" />
  ),
} satisfies Record<string, ReactNode>;

const lucide = { refresh: RefreshCw, close: X, home: House, "chevron-right": ChevronRight } as const;

export type IconName = keyof typeof provided | keyof typeof lucide;

type IconProps = {
  name: IconName;
  size?: number;
  strokeWidth?: number;
  className?: string;
  /** 의미 있는 아이콘일 때만 지정. 없으면 장식으로 처리(aria-hidden) */
  label?: string;
};

export function Icon({ name, size = 20, strokeWidth = 1.7, className, label }: IconProps) {
  const a11y = label ? { role: "img", "aria-label": label } : { "aria-hidden": true as const };

  if (name in lucide) {
    const L = lucide[name as keyof typeof lucide];
    return <L size={size} strokeWidth={strokeWidth} className={className} {...a11y} />;
  }

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      focusable="false"
      {...a11y}
    >
      {provided[name as keyof typeof provided]}
    </svg>
  );
}
