import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { DEMO_COOKIE, DEV_SESSION_COOKIE, devAuthEnabled } from "@/lib/auth";
import { apiError } from "@/lib/api";

/** 개발 전용 로컬 계정 세션. 운영 환경에서는 항상 404 */
export async function POST() {
  if (!devAuthEnabled()) return apiError("NOT_FOUND", "사용할 수 없어요.", 404);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(DEV_SESSION_COOKIE, `dev_${randomUUID()}`, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30 });
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(DEV_SESSION_COOKIE);
  res.cookies.delete(DEMO_COOKIE);
  return res;
}
