import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { withSentryConfig } from '@sentry/nextjs/config';

import nextI18nConfig from './next-i18next.config.js';
import { env } from './src/integrations/env/server.mjs';

const appDir = path.dirname(fileURLToPath(import.meta.url));
const monorepoRoot = path.join(appDir, '..', '..');

/** @type {import('next').NextConfig} */
const nextConfig = {
  // `*.dev.tsx`: pages that only exist in development (never built for production).
  pageExtensions: [
    'page.tsx',
    'page.ts',
    ...(process.env.NODE_ENV === 'development' ? ['dev.tsx'] : []),
  ],
  outputFileTracingRoot: monorepoRoot,
  outputFileTracingIncludes: {
    '/**/*': ['./next-i18next.config.js', './public/locales/**/*'],
  },
  transpilePackages: ['@logpose/contracts'],
  i18n: nextI18nConfig.i18n,
  // La mete en el código del navegador, aunque no empiece por `NEXT_PUBLIC_`. No es secreta.
  env: { NEXT_SENTRY_DSN: process.env.NEXT_SENTRY_DSN ?? '' },

  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
        ],
      },
    ];
  },

  async rewrites() {
    return {
      beforeFiles: [
        {
          source: '/api/:path*',
          destination: `${env.API_INTERNAL_URL}/api/:path*`,
        },
      ],
    };
  },
};

// Sube a Sentry los mapas del código, para que cada error diga su línea real, y los borra de la web publicada.
export default withSentryConfig(nextConfig, {
  org: 'logpose-app',
  project: 'logpose-web',
  authToken: process.env.SENTRY_AUTH_TOKEN,
  telemetry: false,
  // Ese aviso es del App Router, que aquí no se usa.
  suppressOnRouterTransitionStartWarning: true,
});
