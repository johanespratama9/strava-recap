/**
 * Utilities for exporting activity history to CSV and JSON formats.
 */

function formatDurationSeconds(totalSeconds) {
  const sec = Math.max(0, Math.round(Number(totalSeconds) || 0));
  const hours = Math.floor(sec / 3600);
  const minutes = Math.floor((sec % 3600) / 60);
  const seconds = sec % 60;
  if (hours > 0) {
    return `${hours}h ${String(minutes).padStart(2, '0')}m ${String(seconds).padStart(2, '0')}s`;
  }
  return `${minutes}m ${String(seconds).padStart(2, '0')}s`;
}

export function escapeCsvCell(value) {
  if (value === null || value === undefined) return '';
  let str = String(value);
  // Prevent spreadsheet formula injection on text values
  if (/^[=+\-@\t\r]/.test(str) && Number.isNaN(Number(str))) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function serializeActivityForExport(act) {
  const distanceMeters = Number(act.distance || 0);
  const movingTime = Number(act.movingTime || 0);
  const elapsedTime = Number(act.elapsedTime || 0);
  const avgSpeedMs = Number(act.averageSpeed || 0);
  const maxSpeedMs = Number(act.maxSpeed || 0);

  return {
    id: act.id,
    stravaActivityId: act.stravaActivityId != null ? String(act.stravaActivityId) : '',
    name: act.name || '',
    sportType: act.sportType || '',
    activityType: act.activityType || '',
    startDateLocal: act.startDateLocal instanceof Date
      ? act.startDateLocal.toISOString()
      : String(act.startDateLocal || ''),
    distanceKm: Number((distanceMeters / 1000).toFixed(2)),
    movingTimeSeconds: movingTime,
    movingTimeFormatted: formatDurationSeconds(movingTime),
    elapsedTimeSeconds: elapsedTime,
    elevationGainMeters: Math.round(Number(act.totalElevationGain || 0)),
    averageSpeedKmh: Number((avgSpeedMs * 3.6).toFixed(2)),
    maxSpeedKmh: Number((maxSpeedMs * 3.6).toFixed(2)),
    averageHeartrate: act.averageHeartrate != null ? Number(act.averageHeartrate) : null,
    calories: act.calories != null ? Number(act.calories) : null,
    kudosCount: Number(act.kudosCount || 0),
    achievementCount: Number(act.achievementCount || 0),
    timezone: act.timezone || '',
  };
}

const CSV_COLUMNS = [
  { key: 'startDateLocal', label: 'Date (Local)' },
  { key: 'name', label: 'Activity Name' },
  { key: 'sportType', label: 'Sport Type' },
  { key: 'activityType', label: 'Activity Type' },
  { key: 'distanceKm', label: 'Distance (km)' },
  { key: 'movingTimeFormatted', label: 'Moving Time' },
  { key: 'movingTimeSeconds', label: 'Moving Time (s)' },
  { key: 'elapsedTimeSeconds', label: 'Elapsed Time (s)' },
  { key: 'elevationGainMeters', label: 'Elevation Gain (m)' },
  { key: 'averageSpeedKmh', label: 'Avg Speed (km/h)' },
  { key: 'maxSpeedKmh', label: 'Max Speed (km/h)' },
  { key: 'averageHeartrate', label: 'Avg Heartrate (bpm)' },
  { key: 'calories', label: 'Calories' },
  { key: 'kudosCount', label: 'Kudos' },
  { key: 'achievementCount', label: 'Achievements' },
  { key: 'timezone', label: 'Timezone' },
  { key: 'stravaActivityId', label: 'Strava Activity ID' },
];

export function activitiesToCsv(activities) {
  const header = CSV_COLUMNS.map((col) => escapeCsvCell(col.label)).join(',');
  const rows = activities.map((act) => {
    const row = serializeActivityForExport(act);
    return CSV_COLUMNS.map((col) => escapeCsvCell(row[col.key])).join(',');
  });
  // Prefix UTF-8 BOM so Excel opens UTF-8 characters cleanly
  return `\uFEFF${[header, ...rows].join('\r\n')}`;
}

export function activitiesToJson(activities) {
  return JSON.stringify(activities.map(serializeActivityForExport), null, 2);
}
