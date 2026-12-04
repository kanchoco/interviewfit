"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { Button } from "@/components/ui/Button";
import { enabledAirlines } from "@/config/airlines";
import s from "./forms.module.css";

/** 목표 항공사 저장 (프로필) */
export function TargetAirlineForm({ current, disabled }: { current: string | null; disabled?: boolean }) {
  const id = useId();
  const router = useRouter();
  const [value, setValue] = useState(current ?? "");
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [message, setMessage] = useState("");

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setState("saving");
    const res = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ targetAirlineId: value || null }),
    });
    if (res.ok) {
      setState("saved");
      setMessage("저장했어요.");
      router.refresh();
    } else {
      const j = await res.json().catch(() => null);
      setState("error");
      setMessage(j?.error?.message ?? "저장하지 못했어요.");
    }
  };

  return (
    <form onSubmit={save} className={s.inline}>
      <label htmlFor={id} className="sr-only">
        목표 항공사
      </label>
      <select id={id} value={value} onChange={(e) => setValue(e.target.value)} className={s.select} disabled={disabled}>
        <option value="">선택 안 함</option>
        {enabledAirlines.map((a) => (
          <option key={a.id} value={a.id}>
            {a.name}
          </option>
        ))}
      </select>
      <Button type="submit" size="sm" variant="secondary" disabled={disabled || state === "saving" || value === (current ?? "")}>
        {state === "saving" ? "저장 중…" : "저장"}
      </Button>
      <span role="status" className={state === "error" ? s.err : s.ok}>
        {state === "saved" || state === "error" ? message : ""}
      </span>
    </form>
  );
}
