import { NextResponse } from "next/server";
import { DEMO_COOKIE, getCurrentUser } from "@/lib/auth";
import { apiError, readJson } from "@/lib/api";

/** 데모 모드 켜기/끄기. 데모 데이터는 읽기 전용이며 실제 계정 데이터와 분리된다 */
export async function POST(req: Request) {
  if (!(await getCurrentUser())) return apiError("UNAUTHENTICATED", "로그인이 필요해요.", 401);
  const body = (await readJson(req).catch(() => ({}))) as { enabled?: unknown };
  const res = NextResponse.json({ demo: body.enabled === true });
  if (body.enabled === true) res.cookies.set(DEMO_COOKIE, "1", { httpOnly: true, sameSite: "lax", path: "/" });
  else res.cookies.delete(DEMO_COOKIE);
  return res;
}
