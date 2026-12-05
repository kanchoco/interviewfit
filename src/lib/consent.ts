import type { Consent, ConsentPurpose } from "./db/types";

export const CONSENT_VERSION = "2026-12-draft";

/** 전문가 열람·데이터셋 재사용·샘플 공개는 아직 운영 전이라 동의를 받지 않는다 (기본 미동의) */
export const enabledConsentPurposes: ConsentPurpose[] = ["voice_processing"];

export function hasConsent(consents: Consent[], purpose: ConsentPurpose): boolean {
  return consents.some((c) => c.purpose === purpose && !c.revokedAt);
}
