# Architecture Overview

## Monorepo Layout

- `client/` — React 18 + Vite + Tailwind CSS v4 + Recharts + Framer Motion + `html-to-image` + `jszip`.
- `server/` — Node.js + Express.js + Prisma ORM (MySQL 8+ / MariaDB) + Axios + Zod + Helmet.

## Security Boundaries

1. **Token Isolation**: Strava `client_secret`, `access_token`, and `refresh_token` never leave the backend. Tokens are encrypted at rest with AES-256-GCM (`server/src/utils/crypto.js`).
2. **Session Authentication**: HTTP-only `SameSite=Lax` JWT cookie (`sw_session`) with `requireAuth` middleware enforcing user-scoped database queries (`where: { userId: req.user.id }`).
3. **OAuth CSRF State**: HMAC-SHA256 signed `state` parameter validated on callback with `crypto.timingSafeEqual`.
