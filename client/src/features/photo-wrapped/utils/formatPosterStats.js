export function formatPaceFromSeconds(secPerKm) {
  if (!secPerKm || secPerKm <= 0) return null;
  const mins = Math.floor(secPerKm / 60);
  const secs = Math.round(secPerKm % 60);
  if (secs === 60) return `${mins + 1}:00 /KM`;
  return `${mins}:${String(secs).padStart(2, '0')} /KM`;
}

const CYCLING_SPORTS = new Set([
  'Ride',
  'VirtualRide',
  'GravelRide',
  'MountainBikeRide',
  'EBikeRide',
  'Velomobile',
]);

/**
 * Formats Strava-style distance and pace (or speed for cycling) for a single route.
 */
export function formatRouteMetrics(route) {
  if (!route) return { distanceLabel: '—', paceLabel: null, isRide: false };
  const distKm = Number(route.distanceKm || 0);
  const movingSec = Number(route.movingTimeSeconds || 0);
  const isRide = CYCLING_SPORTS.has(route.sportType);

  const distanceLabel =
    distKm >= 100
      ? `${distKm.toFixed(1)} km`
      : `${distKm.toFixed(2)} km`;

  let paceLabel = null;
  if (distKm > 0 && movingSec > 0) {
    if (isRide) {
      const speedKmh = distKm / (movingSec / 3600);
      paceLabel = `${speedKmh.toFixed(1)} km/h`;
    } else {
      const secPerKm = movingSec / distKm;
      const mins = Math.floor(secPerKm / 60);
      const secs = Math.round(secPerKm % 60);
      paceLabel =
        secs === 60
          ? `${mins + 1}:00 /km`
          : `${mins}:${String(secs).padStart(2, '0')} /km`;
    }
  }

  return { distanceLabel, paceLabel, isRide };
}
