import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeAnnualStats,
  computePersonalRecords,
  normalizeSportType,
} from '../src/services/analytics/analyticsService.js';
import {
  buildWrappedSlides,
  determineAthletePersonality,
} from '../src/services/wrapped/wrappedService.js';
import { mapStravaActivityToRecord } from '../src/services/sync/syncService.js';

const mockActivities = [
  {
    id: 1,
    stravaActivityId: BigInt(1001),
    name: 'Morning 10K Tempo',
    sportType: 'Run',
    activityType: 'Run',
    distance: 10200,
    movingTime: 2700,
    elapsedTime: 2800,
    totalElevationGain: 85,
    averageSpeed: 3.777,
    maxSpeed: 4.5,
    calories: 620,
    startDateLocal: new Date('2026-03-14T06:30:00Z'),
  },
  {
    id: 2,
    stravaActivityId: BigInt(1002),
    name: 'Weekend Mountain Climb',
    sportType: 'Ride',
    activityType: 'Ride',
    distance: 65000,
    movingTime: 9000,
    elapsedTime: 9500,
    totalElevationGain: 1450,
    averageSpeed: 7.222,
    maxSpeed: 15.2,
    calories: null, // intentionally missing calories
    startDateLocal: new Date('2026-07-19T07:00:00Z'),
  },
  {
    id: 3,
    stravaActivityId: BigInt(1003),
    name: 'Easy Recovery Run',
    sportType: 'Run',
    activityType: 'Run',
    distance: 5100,
    movingTime: 1650,
    elapsedTime: 1700,
    totalElevationGain: 30,
    averageSpeed: 3.09,
    maxSpeed: 3.8,
    calories: 310,
    startDateLocal: new Date('2026-07-22T17:30:00Z'),
  },
];

test('normalizeSportType groups Strava sport types accurately', () => {
  assert.equal(normalizeSportType('TrailRun', 'Run'), 'Run');
  assert.equal(normalizeSportType('GravelRide', 'Ride'), 'Ride');
  assert.equal(normalizeSportType('Hike', 'Hike'), 'Hike');
  assert.equal(normalizeSportType('Walk', 'Walk'), 'Walk');
  assert.equal(normalizeSportType('Swim', 'Swim'), 'Swim');
  assert.equal(normalizeSportType('Yoga', 'Workout'), 'Other');
});

test('computeAnnualStats aggregates distance, time, elevation, active days, and missing calories', () => {
  const stats = computeAnnualStats(mockActivities);
  assert.equal(stats.totalActivities, 3);
  assert.equal(stats.totalDistanceKm, 80.3);
  assert.equal(stats.totalMovingTimeSeconds, 13350);
  assert.equal(stats.totalElevationGain, 1565);
  assert.equal(stats.activeDays, 3);
  assert.equal(stats.hasCaloriesData, true);
  assert.equal(stats.totalCalories, 930);
  assert.equal(stats.mostActiveMonth, 7);
  assert.equal(stats.longestActivity.name, 'Weekend Mountain Climb');
});

test('computePersonalRecords never fabricates records for unattained race distances', () => {
  const records = computePersonalRecords(mockActivities);
  const categories = records.map((r) => r.category);

  // Max run was 10.2km, so 1k, 5k, 10k should exist, but half marathon & marathon MUST NOT exist
  assert.ok(categories.includes('fastest_1k'));
  assert.ok(categories.includes('fastest_5k'));
  assert.ok(categories.includes('fastest_10k'));
  assert.ok(!categories.includes('fastest_half_marathon'));
  assert.ok(!categories.includes('fastest_marathon'));

  assert.ok(categories.includes('longest_ride'));
  assert.ok(categories.includes('fastest_average_speed_ride'));
});

test('buildWrappedSlides generates all 11 slides with verified data', () => {
  const stats = computeAnnualStats(mockActivities);
  const records = computePersonalRecords(mockActivities);
  const personality = determineAthletePersonality(stats, mockActivities);
  const slides = buildWrappedSlides({
    user: { name: 'Alex Runner', profilePicture: null },
    year: 2026,
    stats,
    records,
    personality,
  });

  assert.equal(slides.length, 11);
  assert.equal(slides[0].id, 'intro');
  assert.equal(slides[10].id, 'summary');
  assert.equal(slides[1].data.totalDistanceKm, 80.3);
});

test('mapStravaActivityToRecord maps Strava API payload with BigInt activity ID', () => {
  const mapped = mapStravaActivityToRecord(1, {
    id: 9876543210123,
    name: 'Test Run',
    sport_type: 'Run',
    type: 'Run',
    distance: 5000,
    moving_time: 1500,
    elapsed_time: 1550,
    total_elevation_gain: 40,
    average_speed: 3.33,
    max_speed: 4.1,
    start_date: '2026-05-01T00:00:00Z',
    start_date_local: '2026-05-01T07:00:00Z',
    timezone: '(GMT+07:00) Asia/Jakarta',
    private: false,
  });
  assert.equal(mapped.stravaActivityId, BigInt(9876543210123));
  assert.equal(mapped.userId, 1);
  assert.equal(mapped.distance, 5000);
});
