# Database Design (MySQL + Prisma)

Schema defined in `server/prisma/schema.prisma`:

- **User**: Core athlete record (`id`, `name`, `email`, `profilePicture`).
- **StravaAccount**: Encrypted OAuth tokens (`accessTokenEncrypted`, `refreshTokenEncrypted`), `athleteId` (`BigInt`), `expiresAt`, `scopes`.
- **Activity**: Deduplicated by `stravaActivityId` (`BigInt`), stores `distance` (meters), `movingTime` (seconds), `elapsedTime` (seconds), `totalElevationGain` (meters), `averageSpeed`, `maxSpeed`, `calories`, `startDate`, `startDateLocal`, `timezone`, and optional `rawData` JSON. Indexed on `(userId, startDateLocal)`, `(userId, sportType)`, `(userId, distance)`.
- **YearlySummary**: Materialized annual summary per `(userId, year)`.
- **PersonalRecord**: Verified annual records per `(userId, year, category, activityType)` with `isEstimate` flag.
- **SyncHistory**: Audit trail of sync runs (`NOT_SYNCHRONIZED`, `SYNCHRONIZING`, `SUCCESS`, `FAILED`).
