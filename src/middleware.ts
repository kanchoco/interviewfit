import { NextResponse, type NextRequest } from "next/server";

/**
 * CSRF 방어: 상태를 바꾸는 API 요청은 같은 출처에서 온 것만 허용한다.
 * (세션 쿠키는 SameSite=Lax이며, 여기서 Origin/Sec-Fetch-Site를 한 번 더 확인)
 */
export function middleware(req: NextRequest) {
  if (req.method === "GET" || req.method === "HEAD" || req.method === "OPTIONS") return NextResponse.next();
  const site = req.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") return forbidden();
  const origin = req.headers.get("origin");
  if (origin) {
    let host: string;
    try {
      host = new URL(origin).host;
    } catch {
      return forbidden();
    }
    const expected = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
    if (host !== expected) return forbidden();
  }
  return NextResponse.next();
}

function forbidden() {
  return NextResponse.json({ error: { code: "FORBIDDEN_ORIGIN", message: "허용되지 않은 요청이에요." } }, { status: 403 });
}

export const config = { matcher: "/api/:path*" };
