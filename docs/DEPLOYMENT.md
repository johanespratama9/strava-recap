# Deployment Guide (Linux + Reverse Proxy + PM2)

## Architecture
- **Domain / Subdomain**: `strava.your-domain.example` (DocumentRoot: `/var/www/strava-recap` or your web root)
- **Reverse Proxy**: Apache/Nginx proxies all non-`.well-known` traffic to `http://127.0.0.1:3010`.
- **Backend & Static Frontend**: Express serves both `/api/*` and the built `client/dist` static bundle.
- **Database**: MySQL/MariaDB database (e.g. `strava_recap_db`).

## Setup Steps

1. Configure `server/.env` with your `STRAVA_CLIENT_ID`, `STRAVA_CLIENT_SECRET`, database URL, and random secrets (and set Authorization Callback Domain in Strava API settings to your domain).
2. Build frontend:
   ```bash
   npm --prefix client run build
   ```
3. Push database schema:
   ```bash
   npm --prefix server run prisma:push
   ```
4. Start or restart with PM2:
   ```bash
   pm2 start ecosystem.config.cjs
   pm2 save
   ```
5. Verify health endpoint:
   ```bash
   curl http://127.0.0.1:3010/api/health
   ```
