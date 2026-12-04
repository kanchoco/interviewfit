import { NextResponse } from "next/server";
import { isValidAirlineId } from "@/config/airlines";
import { apiError, isResponse, readJson, requireViewer } from "@/lib/api";

export async function GET() {
  const v = await requireViewer();
  if (isResponse(v)) return v;
  return NextResponse.json({ profile: await v.repo.getProfile(v.dataUserId), demo: v.demo });
}

export async function PATCH(req: Request) {
  const v = await requireViewer({ write: true });
  if (isResponse(v)) return v;
  const body = (await readJson(req).catch(() => null)) as Record<string, unknown> | null;
  if (!body) return apiError("BAD_REQUEST", "요청 형식이 올바르지 않아요.", 400);
  const patch: { displayName?: string | null; targetAirlineId?: string | null } = {};
  if ("targetAirlineId" in body) {
    if (body.targetAirlineId !== null && !isValidAirlineId(body.targetAirlineId))
      return apiError("INVALID_AIRLINE", "선택할 수 없는 항공사예요.", 400);
    patch.targetAirlineId = body.targetAirlineId as string | null;
  }
  if ("displayName" in body) {
    const n = typeof body.displayName === "string" ? body.displayName.trim().slice(0, 20) : "";
    patch.displayName = n || null;
  }
  return NextResponse.json({ profile: await v.repo.upsertProfile(v.dataUserId, patch) });
}
