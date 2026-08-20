import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin();

const nextConfig: NextConfig = {
  // 自托管部署（阿里云 ECS）：产出独立运行包，本地构建后 rsync 产物
  // Vercel 会忽略此设置，不影响原有部署流程
  output: 'standalone',
};

export default withNextIntl(nextConfig);
