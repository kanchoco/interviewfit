import s from "@/components/app/app.module.css";

export default function Loading() {
  return (
    <div className={s.card} role="status" aria-live="polite">
      <p className={s.emptyDesc}>불러오는 중이에요…</p>
    </div>
  );
}
