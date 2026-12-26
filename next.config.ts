import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 개발 표시기가 모바일 하단의 홈 버튼을 가리지 않도록 합니다.
  devIndicators: false,
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
