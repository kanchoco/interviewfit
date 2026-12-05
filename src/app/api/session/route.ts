import { NextResponse } from "next/server";
import { DEMO_COOKIE, SESSION_COOKIE, loginAvailable, newSessionValue } from "@/lib/auth";
import { apiError } from "@/lib/api";

/** 테스트 계정(또는 개발 계정) 세션 시작/종료. 로그인 공급자 연동 전 임시 방식 */
export async function POST() {
  if (!loginAvailable()) return apiError("NOT_FOUND", "사용할 수 없어요.", 404);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, newSessionValue(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(SESSION_COOKIE);
  res.cookies.delete(DEMO_COOKIE);
  return res;
}
