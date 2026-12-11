# REST API Reference

## Authentication
- `GET /api/auth/config` — Check whether Strava OAuth is configured.
- `GET /api/auth/strava` — Redirect to Strava OAuth (`?private=true` requests `activity:read_all`).
- `GET /api/auth/strava/callback` — OAuth callback handler.
- `POST /api/auth/logout` — Clear session cookie.
- `GET /api/auth/me` — Get current authenticated user.
- `DELETE /api/auth/strava/disconnect` — Revoke Strava token and remove Strava connection.

## Activities
- `GET /api/activities` — Paginated, searchable, filterable, sortable activities.
- `GET /api/activities/:id` — Single activity detail (user-isolated).
- `POST /api/activities/sync` — Trigger incremental Strava sync.
- `GET /api/activities/stats?year=2026` — Yearly activity statistics.

## Analytics
- `GET /api/analytics/overview?year=2026` — Full overview + pace progression.
- `GET /api/analytics/monthly?year=2026` — Monthly breakdown.
- `GET /api/analytics/activity-types?year=2026` — Sport type distribution.
- `GET /api/analytics/personal-records?year=2026` — Verified personal records.

## Wrapped
- `GET /api/wrapped/:year` — Get full Wrapped payload + 11 slides.
- `POST /api/wrapped/:year/generate` — Force recalculation and return Wrapped payload.
- `GET /api/wrapped/:year/slides` — Get 11 slides array.

## System & Webhooks
- `GET /api/health` — Database and service health check.
- `GET /api/sync/status` — Latest sync status.
- `GET /api/webhooks/strava` — Strava webhook subscription verification.
- `POST /api/webhooks/strava` — Strava webhook event receiver.
