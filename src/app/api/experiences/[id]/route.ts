import { NextResponse } from "next/server";
import { parseExperienceInput } from "@/domain/experience";
import { apiError, isResponse, readJson, requireViewer } from "@/lib/api";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  const v = await requireViewer();
  if (isResponse(v)) return v;
  const e = await v.repo.getExperience(v.dataUserId, (await params).id);
  return e ? NextResponse.json({ experience: e }) : apiError("NOT_FOUND", "경험 카드를 찾을 수 없어요.", 404);
}

export async function PATCH(req: Request, { params }: Ctx) {
  const v = await requireViewer({ write: true });
  if (isResponse(v)) return v;
  const raw = await readJson(req).catch(() => null);
  if (!raw) return apiError("BAD_REQUEST", "요청 형식이 올바르지 않아요.", 400);
  const { value, errors } = parseExperienceInput(raw);
  if (Object.keys(errors).length) return NextResponse.json({ error: { code: "VALIDATION", message: "입력 내용을 확인해 주세요.", fields: errors } }, { status: 400 });
  const e = await v.repo.updateExperience(v.dataUserId, (await params).id, value);
  return e ? NextResponse.json({ experience: e }) : apiError("NOT_FOUND", "경험 카드를 찾을 수 없어요.", 404);
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const v = await requireViewer({ write: true });
  if (isResponse(v)) return v;
  const ok = await v.repo.deleteExperience(v.dataUserId, (await params).id);
  return ok ? NextResponse.json({ ok: true }) : apiError("NOT_FOUND", "경험 카드를 찾을 수 없어요.", 404);
}
