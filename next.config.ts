import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // 테스트에서 dev 서버와 프로덕션 서버를 동시에 띄울 때 빌드 폴더 충돌 방지
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
};

export default nextConfig;
