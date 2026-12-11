import test from 'node:test';
import assert from 'node:assert/strict';
import {
  activitiesToCsv,
  activitiesToJson,
  escapeCsvCell,
  serializeActivityForExport,
} from '../src/utils/activityExport.js';

const sampleActivities = [
  {
    id: 1,
    stravaActivityId: 12345678901234n,
    name: 'Morning Run, "Fast" Pace',
    sportType: 'Run',
    activityType: 'Run',
    startDateLocal: new Date('2026-05-10T06:00:00.000Z'),
    distance: 10500,
    movingTime: 3065,
    elapsedTime: 3120,
    totalElevationGain: 85.4,
    averageSpeed: 3.425,
    maxSpeed: 4.5,
    averageHeartrate: 152,
    calories: 640,
    kudosCount: 12,
    achievementCount: 3,
    timezone: '(GMT+07:00) Asia/Jakarta',
  },
  {
    id: 2,
    stravaActivityId: 98765432109876n,
    name: '=SUM(A1:A2)',
    sportType: 'Ride',
    activityType: 'Ride',
    startDateLocal: '2026-05-12T07:30:00.000Z',
    distance: 42195,
    movingTime: 5400,
    elapsedTime: 5500,
    totalElevationGain: 320,
    averageSpeed: 7.814,
    maxSpeed: 12.1,
    averageHeartrate: null,
    calories: null,
    kudosCount: 5,
    achievementCount: 1,
    timezone: '(GMT+07:00) Asia/Jakarta',
  },
];

test('escapeCsvCell handles quotes, commas, and formula injection', () => {
  assert.equal(escapeCsvCell('hello, "world"'), '"hello, ""world"""');
  assert.equal(escapeCsvCell('=CMD()'), "'=CMD()");
  assert.equal(escapeCsvCell(-42), '-42');
  assert.equal(escapeCsvCell(null), '');
});

test('serializeActivityForExport converts BigInt, distance, and speed', () => {
  const serialized = serializeActivityForExport(sampleActivities[0]);
  assert.equal(serialized.stravaActivityId, '12345678901234');
  assert.equal(serialized.distanceKm, 10.5);
  assert.equal(serialized.movingTimeFormatted, '51m 05s');
  assert.equal(serialized.elevationGainMeters, 85);
  assert.equal(serialized.averageSpeedKmh, 12.33);
});

test('activitiesToCsv outputs UTF-8 BOM, headers, and escaped rows', () => {
  const csv = activitiesToCsv(sampleActivities);
  assert.ok(csv.startsWith('\uFEFFDate (Local),Activity Name,'));
  const lines = csv.split('\r\n');
  assert.equal(lines.length, 3);
  assert.ok(lines[1].includes('"Morning Run, ""Fast"" Pace"'));
  assert.ok(lines[2].includes("'=SUM(A1:A2)"));
});

test('activitiesToJson outputs valid JSON with stringified stravaActivityId', () => {
  const json = activitiesToJson(sampleActivities);
  const parsed = JSON.parse(json);
  assert.equal(parsed.length, 2);
  assert.equal(parsed[0].stravaActivityId, '12345678901234');
  assert.equal(parsed[1].movingTimeFormatted, '1h 30m 00s');
});
