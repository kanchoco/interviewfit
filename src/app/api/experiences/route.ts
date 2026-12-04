import { NextResponse } from "next/server";
import { parseExperienceInput } from "@/domain/experience";
import { apiError, isResponse, rateLimit, readJson, requireViewer } from "@/lib/api";

export async function GET() {
  const v = await requireViewer();
  if (isResponse(v)) return v;
  return NextResponse.json({ experiences: await v.repo.listExperiences(v.dataUserId) });
}

export async function POST(req: Request) {
  const v = await requireViewer({ write: true });
  if (isResponse(v)) return v;
  if (!rateLimit(`exp:${v.dataUserId}`, 30, 60_000)) return apiError("RATE_LIMITED", "잠시 후 다시 시도해 주세요.", 429);
  const raw = await readJson(req).catch(() => null);
  if (!raw) return apiError("BAD_REQUEST", "요청 형식이 올바르지 않아요.", 400);
  const { value, errors } = parseExperienceInput(raw);
  if (Object.keys(errors).length) return NextResponse.json({ error: { code: "VALIDATION", message: "입력 내용을 확인해 주세요.", fields: errors } }, { status: 400 });
  if ((await v.repo.listExperiences(v.dataUserId)).length >= 100) return apiError("LIMIT", "경험 카드는 100개까지 저장할 수 있어요.", 409);
  return NextResponse.json({ experience: await v.repo.createExperience(v.dataUserId, value) }, { status: 201 });
}
