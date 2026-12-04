import { NextResponse } from "next/server";
import { isResponse, requireViewer } from "@/lib/api";
import { deleteUserAudio } from "@/lib/storage";

/** 내 연습 데이터 전체 삭제 (프로필, 경험 카드, 면접 기록, 음성, 평가, 동의 기록) */
export async function DELETE() {
  const v = await requireViewer({ write: true });
  if (isResponse(v)) return v;
  await v.repo.deleteAllUserData(v.dataUserId);
  await deleteUserAudio(v.dataUserId);
  return NextResponse.json({ ok: true });
}
