import "server-only";
import { redirect } from "next/navigation";
import { getRepository, type Repository } from "./db";
import { getCurrentUser, type AppUser } from "./auth";

export type Viewer = {
  user: AppUser;
  /** 저장소 조회에 쓰는 사용자 ID (로그인 계정 ID) */
  dataUserId: string;
  repo: Repository;
};

/** 로그인한 사용자와 저장소. 비로그인이거나 저장소가 없으면 null */
export async function getViewer(): Promise<Viewer | null> {
  const user = await getCurrentUser();
  if (!user) return null;
  const repo = getRepository();
  if (!repo) return null;
  return { user, repo, dataUserId: user.id };
}

/** 앱 페이지용: 비로그인이면 로그인 화면으로 이동 */
export async function requirePageViewer(): Promise<Viewer> {
  const v = await getViewer();
  if (!v) redirect("/login?next=/dashboard");
  return v;
}
