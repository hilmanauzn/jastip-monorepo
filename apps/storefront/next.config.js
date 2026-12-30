/** @type {import('next').NextConfig} */
const path = require('path');

const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@jastip/ui', '@jastip/api-client', '@jastip/shared-types'],
  images: {
    remotePatterns: [{ protocol: 'http', hostname: 'localhost' }],
  },
  webpack(config) {
    config.resolve.alias = {
      ...config.resolve.alias,
      '@': path.resolve(__dirname, 'src'),
    };
    return config;
  },
};

module.exports = nextConfig;
