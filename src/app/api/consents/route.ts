import { NextResponse } from "next/server";
import { apiError, isResponse, readJson, requireViewer } from "@/lib/api";
import { consentPurposes, type ConsentPurpose } from "@/lib/db";
import { CONSENT_VERSION, enabledConsentPurposes as enabledPurposes } from "@/lib/consent";


export async function GET() {
  const v = await requireViewer();
  if (isResponse(v)) return v;
  return NextResponse.json({ consents: await v.repo.listConsents(v.dataUserId) });
}

export async function POST(req: Request) {
  const v = await requireViewer({ write: true });
  if (isResponse(v)) return v;
  const body = (await readJson(req).catch(() => null)) as { purpose?: unknown; granted?: unknown } | null;
  const purpose = body?.purpose as ConsentPurpose;
  if (!consentPurposes.includes(purpose)) return apiError("BAD_REQUEST", "알 수 없는 동의 항목이에요.", 400);
  if (!enabledPurposes.includes(purpose) && body?.granted === true)
    return apiError("NOT_AVAILABLE", "아직 제공하지 않는 항목이에요.", 409);
  const consent = await v.repo.setConsent(v.dataUserId, purpose, body?.granted === true, CONSENT_VERSION);
  return NextResponse.json({ consent });
}
