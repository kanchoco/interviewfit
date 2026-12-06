import { NextResponse } from "next/server";
import { apiError, isResponse, readJson, requireViewer } from "@/lib/api";
import { LEGAL_VERSION } from "@/content/legal";
import { clearSessionCookie } from "@/lib/auth/session";
import { getAuthStore } from "@/lib/auth/store";
import { deleteUserAudio } from "@/lib/storage";

/**
 * DELETE /api/account            내 연습 데이터 전체 삭제 (프로필, 경험 카드, 면접 기록, 음성, 평가, 기능 동의 기록)
 * DELETE /api/account?scope=account  회원 탈퇴: 위 데이터 + 계정·세션·가입 동의 기록 삭제
 */
export async function DELETE(req: Request) {
  const v = await requireViewer({ write: true });
  if (isResponse(v)) return v;
  await v.repo.deleteAllUserData(v.dataUserId);
  await deleteUserAudio(v.dataUserId);
  if (new URL(req.url).searchParams.get("scope") !== "account") return NextResponse.json({ ok: true });

  const store = getAuthStore();
  if (!store) return apiError("UNAVAILABLE", "지금은 탈퇴를 처리할 수 없어요.", 503);
  await store.deleteUser(v.user.id);
  const res = NextResponse.json({ ok: true, deletedAccount: true });
  clearSessionCookie(res);
  return res;
}

/** PATCH /api/account  { marketing: boolean }  선택 동의 변경 (버전·시각 기록) */
export async function PATCH(req: Request) {
  const v = await requireViewer({ write: true });
  if (isResponse(v)) return v;
  const store = getAuthStore();
  if (!store) return apiError("UNAVAILABLE", "지금은 변경할 수 없어요.", 503);
  const body = (await readJson(req).catch(() => ({}))) as { marketing?: unknown };
  if (typeof body.marketing !== "boolean") return apiError("BAD_REQUEST", "요청 형식이 올바르지 않아요.", 400);
  const c = await store.setAccountConsent(v.user.id, "marketing", body.marketing, LEGAL_VERSION);
  return NextResponse.json({ consent: c });
}
