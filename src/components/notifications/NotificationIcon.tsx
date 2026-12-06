/** 알림 전용 아이콘: public/assets/icons/notifications/*.svg 와 같은 도형 (색은 currentColor) */
const shapes: Record<string, string> = {
  "arrow-left": '<path d="m12 5-7 7 7 7M5 12h15"/>',
  "bell": '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',
  "book": '<path d="M12 5C9 3 5 3 3 4v15c3-1 6-1 9 1 3-2 6-2 9-1V4c-2-1-6-1-9 1v15"/>',
  "chart": '<path d="M4 19V5m0 14h16M8 15v-4m4 4V7m4 8V4"/>',
  "check-all": '<path d="m3 12 4 4 9-9m-5 8 3 3 8-10"/>',
  "chevron-right": '<path d="m9 6 6 6-6 6"/>',
  "info": '<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10h.01"/>',
  "megaphone": '<path d="M3 9h5l12-5v16L8 15H3zM8 15l2 6h3l-2-5"/>',
  "settings": '<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="9" cy="6" r="2" fill="#fff"/><circle cx="15" cy="12" r="2" fill="#fff"/><circle cx="9" cy="18" r="2" fill="#fff"/>',
  "shield": '<path d="M12 3 4 6v6c0 5 4 8 8 10 4-2 8-5 8-10V6zM8 12l3 3 5-6"/>',
  "target": '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><path d="m12 12 8-8"/>',
  "trophy": '<path d="M8 3h8v7a4 4 0 0 1-8 0zM8 5H4v3a4 4 0 0 0 4 4m8-7h4v3a4 4 0 0 1-4 4M12 14v5m-5 2h10"/>',
};

export type NotificationIconName = keyof typeof shapes;

export function NotificationIcon({ name, size = 22, className }: { name: string; size?: number; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className}
      dangerouslySetInnerHTML={{ __html: shapes[name] ?? shapes.bell }}
    />
  );
}
