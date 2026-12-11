# STRAVA WRAPPED 2026

> **Every Mile Has a Story.**

An interactive annual sports activity recap platform inspired by Spotify Wrapped, Strava Year in Sport, and modern editorial data visualization.

## Features

- **Strava OAuth 2.0**: Secure read-only authentication (`read`, `activity:read`, optional `activity:read_all`), AES-256-GCM encrypted token storage, automatic token refresh, and one-click disconnect/revocation.
- **Incremental Activity Sync**: Paginated Strava synchronization with deduplication by `stravaActivityId`, exponential backoff retries, and webhook support.
- **Dark Premium Dashboard**: Yearly KPIs, sync status indicator, monthly distance chart, sport breakdown, and latest activity.
- **Editorial Analytics & Verified PRs**: Searchable, filterable, sortable activity history with pace progression (`min/km`) and verifiable personal records.
- **11-Slide Wrapped Storytelling**: Full-screen animated slides with keyboard, button, and touch/swipe navigation.
- **Social Media Export**: Export individual slides, the final summary card, or all 11 slides as a ZIP in Instagram Story (`1080×1920`), Feed (`1080×1350`), and Square (`1080×1080`) formats.

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Database Schema](docs/DATABASE.md)
- [REST API Reference](docs/API.md)
- [Deployment Guide](docs/DEPLOYMENT.md)

## Quick Start

```bash
# Install dependencies
npm --prefix server install
npm --prefix client install

# Configure server/.env (see .env.example)
# Push Prisma schema to MySQL
npm --prefix server run prisma:push

# Run development servers
npm run dev
```
