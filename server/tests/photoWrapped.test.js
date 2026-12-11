import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSharedOverlayPaths,
  buildSpiderWebRoutes,
  decodePolyline,
  polylineToSvgPath,
} from '../../client/src/features/photo-wrapped/utils/polyline.js';

test('decodePolyline decodes Strava encoded polyline accurately', () => {
  const encoded = '_p~iF~ps|U_ulLnnqC_mqNvxq`@';
  const pts = decodePolyline(encoded);
  assert.equal(pts.length, 3);
  assert.ok(Math.abs(pts[0][0] - 38.5) < 0.01);
  assert.ok(Math.abs(pts[0][1] - -120.2) < 0.01);
});

test('polylineToSvgPath generates valid normalized SVG path', () => {
  const encoded = '_p~iF~ps|U_ulLnnqC_mqNvxq`@';
  const svgPath = polylineToSvgPath(encoded, 100, 100, 8);
  assert.ok(typeof svgPath === 'string');
  assert.ok(svgPath.startsWith('M'));
  assert.ok(svgPath.includes('L'));
});

test('buildSharedOverlayPaths projects multiple routes onto a shared geographic canvas', () => {
  const paths = buildSharedOverlayPaths(
    [
      { activityId: 1, summaryPolyline: '_p~iF~ps|U_ulLnnqC_mqNvxq`@' },
      { activityId: 2, summaryPolyline: '_p~iF~ps|U_ulLnnqC_mqNvxq`@' },
    ],
    540,
    420,
    24
  );
  assert.equal(paths.length, 2);
  assert.ok(paths[0].d.startsWith('M'));
});

test('buildSpiderWebRoutes distributes all routes radially around center safe zone', () => {
  const routes = Array.from({ length: 12 }, (_, idx) => ({
    activityId: idx + 1,
    summaryPolyline: '_p~iF~ps|U_ulLnnqC_mqNvxq`@',
  }));
  const web = buildSpiderWebRoutes(routes, 540, 960, 50, 38, 24, 1);
  assert.equal(web.length, 12);
  assert.ok(web[0].d.startsWith('M'));
});
