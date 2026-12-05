import "server-only";
import { demoRepository } from "./demo-repository";
import { fileRepository } from "./file-repository";
import type { Repository } from "./types";

export * from "./types";

/**
 * 운영 저장소 선택.
 * - 개발: 파일 저장소 (.data)
 * - 운영: DATABASE_URL 기반 어댑터가 아직 없으므로 null (앱 영역은 인증 단계에서 차단됨)
 */
export function getRepository(opts: { demo: boolean }): Repository | null {
  if (opts.demo) return demoRepository;
  if (process.env.NODE_ENV !== "production") return fileRepository;
  return null;
}
