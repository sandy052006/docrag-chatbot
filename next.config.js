/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Allow images from GitHub (for user avatars via NextAuth)
  images: {
    domains: ['avatars.githubusercontent.com'],
  },
};

module.exports = nextConfig;
