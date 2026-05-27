/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    // This instructs Vercel to completely skip ESLint validations during build time
    ignoreDuringBuilds: true,
  },
  typescript: {
    // This allows production build compilation even if there are unmapped type errors
    ignoreBuildErrors: true,
  },
};

export default nextConfig;