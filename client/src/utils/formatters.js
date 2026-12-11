export function formatDistanceKm(metersOrKm, isAlreadyKm = false) {
  const km = isAlreadyKm ? Number(metersOrKm || 0) : Number(metersOrKm || 0) / 1000;
  return km.toLocaleString('en-US', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
}

export function formatDuration(seconds) {
  const total = Math.max(0, Math.round(Number(seconds || 0)));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  if (hours === 0) return `${minutes}m`;
  return `${hours}h ${minutes}m`;
}

export function formatDurationClock(seconds) {
  const total = Math.max(0, Math.round(Number(seconds || 0)));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${minutes}:${String(secs).padStart(2, '0')}`;
}

export function formatPaceMinPerKm(movingTimeSeconds, distanceMeters) {
  const distKm = Number(distanceMeters || 0) / 1000;
  if (distKm <= 0 || !movingTimeSeconds) return '—';
  const secPerKm = Number(movingTimeSeconds) / distKm;
  const mins = Math.floor(secPerKm / 60);
  const secs = Math.round(secPerKm % 60);
  if (secs === 60) return `${mins + 1}:00 /km`;
  return `${mins}:${String(secs).padStart(2, '0')} /km`;
}

export function formatSpeedKmh(metersPerSecond) {
  const kmh = Number(metersPerSecond || 0) * 3.6;
  return `${kmh.toFixed(1)} km/h`;
}

export function formatDateShort(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function formatRecordValue(record) {
  if (!record) return '—';
  if (record.unit === 'seconds') {
    return formatDurationClock(record.value);
  }
  if (record.unit === 'km') {
    return `${Number(record.value).toFixed(2)} km`;
  }
  if (record.unit === 'm') {
    return `${Math.round(Number(record.value)).toLocaleString()} m`;
  }
  if (record.unit === 'km/h') {
    return `${Number(record.value).toFixed(1)} km/h`;
  }
  return `${record.value} ${record.unit}`;
}
