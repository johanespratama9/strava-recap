const decodedCache = new Map();

/**
 * Decodes a Strava / Google encoded polyline string into valid [lat, lng] pairs.
 * Caches decoded results in memory for fast re-renders.
 */
export function decodePolyline(encoded) {
  if (!encoded || typeof encoded !== 'string') return [];
  if (decodedCache.has(encoded)) return decodedCache.get(encoded);

  const points = [];
  let index = 0;
  let lat = 0;
  let lng = 0;

  while (index < encoded.length) {
    let shift = 0;
    let result = 0;
    let byte;
    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20 && index < encoded.length);
    const dLat = result & 1 ? ~(result >> 1) : result >> 1;
    lat += dLat;

    shift = 0;
    result = 0;
    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20 && index < encoded.length);
    const dLng = result & 1 ? ~(result >> 1) : result >> 1;
    lng += dLng;

    const ptLat = lat / 1e5;
    const ptLng = lng / 1e5;
    if (
      Number.isFinite(ptLat) &&
      Number.isFinite(ptLng) &&
      ptLat >= -90 &&
      ptLat <= 90 &&
      ptLng >= -180 &&
      ptLng <= 180
    ) {
      points.push([ptLat, ptLng]);
    }
  }

  if (decodedCache.size > 2000) {
    decodedCache.clear();
  }
  decodedCache.set(encoded, points);
  return points;
}

function perpendicularDistance(pt, lineStart, lineEnd) {
  const [px, py] = pt;
  const [x1, y1] = lineStart;
  const [x2, y2] = lineEnd;
  const dx = x2 - x1;
  const dy = y2 - y1;
  if (dx === 0 && dy === 0) {
    return Math.hypot(px - x1, py - y1);
  }
  const t = ((px - x1) * dx + (py - y1) * dy) / (dx * dx + dy * dy);
  const projX = x1 + t * dx;
  const projY = y1 + t * dy;
  return Math.hypot(px - projX, py - projY);
}

function rdpFilter(pts, epsilon) {
  if (pts.length <= 2) return pts;
  const stack = [[0, pts.length - 1]];
  const keep = new Uint8Array(pts.length);
  keep[0] = 1;
  keep[pts.length - 1] = 1;

  while (stack.length > 0) {
    const [start, end] = stack.pop();
    let maxDist = 0;
    let index = -1;

    for (let i = start + 1; i < end; i++) {
      const d = perpendicularDistance(pts[i], pts[start], pts[end]);
      if (d > maxDist) {
        maxDist = d;
        index = i;
      }
    }

    if (maxDist > epsilon && index !== -1) {
      keep[index] = 1;
      if (index - start > 1) stack.push([start, index]);
      if (end - index > 1) stack.push([index, end]);
    }
  }

  const out = [];
  for (let i = 0; i < pts.length; i++) {
    if (keep[i]) out.push(pts[i]);
  }
  return out;
}

/**
 * Simplifies a coordinate array using Ramer-Douglas-Peucker to preserve true GPX
 * corners and smooth out GPS micro-jitter, capped at maxPoints.
 */
export function simplifyPoints(pts, maxPoints = 80) {
  if (!pts || pts.length <= maxPoints) return pts;

  let minLat = Infinity;
  let maxLat = -Infinity;
  let minLng = Infinity;
  let maxLng = -Infinity;
  for (const [lat, lng] of pts) {
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
    if (lng < minLng) minLng = lng;
    if (lng > maxLng) maxLng = lng;
  }

  const span = Math.max(maxLat - minLat, maxLng - minLng, 0.0001);
  // Start with a small epsilon to remove GPS micro-jitter, then tighten/loosen if needed
  let lo = span * 0.0005;
  let hi = span * 0.08;
  let best = rdpFilter(pts, lo);

  if (best.length <= maxPoints) return best;

  for (let iter = 0; iter < 10; iter++) {
    const mid = (lo + hi) / 2;
    const candidate = rdpFilter(pts, mid);
    if (candidate.length <= maxPoints) {
      best = candidate;
      hi = mid;
    } else {
      lo = mid;
    }
  }

  return best.length >= 2 ? best : [pts[0], pts[pts.length - 1]];
}

/**
 * Normalizes a single encoded polyline into an SVG path string within [width x height],
 * preserving geographic aspect ratio (cos(midLat)) and GPX curve detail.
 */
export function polylineToSvgPath(encoded, width = 100, height = 100, padding = 8) {
  const rawPts = decodePolyline(encoded);
  if (rawPts.length < 2) return null;
  const pts = simplifyPoints(rawPts, 140);

  let minLat = Infinity;
  let maxLat = -Infinity;
  let minLng = Infinity;
  let maxLng = -Infinity;

  for (const [lat, lng] of pts) {
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
    if (lng < minLng) minLng = lng;
    if (lng > maxLng) maxLng = lng;
  }

  const midLatRad = (((minLat + maxLat) / 2) * Math.PI) / 180;
  const cosLat = Math.max(0.2, Math.cos(midLatRad));

  const latSpan = maxLat - minLat || 0.0001;
  const lngSpan = (maxLng - minLng) * cosLat || 0.0001;
  const innerW = width - padding * 2;
  const innerH = height - padding * 2;
  const scale = Math.min(innerW / lngSpan, innerH / latSpan);

  const offsetX = padding + (innerW - lngSpan * scale) / 2;
  const offsetY = padding + (innerH - latSpan * scale) / 2;

  return pts
    .map(([lat, lng], idx) => {
      const x = offsetX + (lng - minLng) * cosLat * scale;
      const y = offsetY + (maxLat - lat) * scale;
      return `${idx === 0 ? 'M' : 'L'}${x.toFixed(2)},${y.toFixed(2)}`;
    })
    .join(' ');
}

/**
 * Projects ALL routes onto a shared geographic bounding box for Full Year Route Overlay.
 */
export function buildSharedOverlayPaths(routes, width = 540, height = 675, padding = 24) {
  const decodedList = [];
  const lats = [];
  const lngs = [];

  for (const r of routes) {
    const raw = decodePolyline(r.summaryPolyline);
    if (raw.length < 2) continue;
    const pts = simplifyPoints(raw, 90);
    decodedList.push({ route: r, pts });
    for (const [lat, lng] of pts) {
      lats.push(lat);
      lngs.push(lng);
    }
  }

  if (decodedList.length === 0) return [];

  lats.sort((a, b) => a - b);
  lngs.sort((a, b) => a - b);

  const useTrim = lats.length > 200;
  const loIdx = useTrim ? Math.floor(lats.length * 0.02) : 0;
  const hiIdx = useTrim ? Math.min(lats.length - 1, Math.floor(lats.length * 0.98)) : lats.length - 1;

  const minLat = lats[loIdx];
  const maxLat = lats[hiIdx];
  const minLng = lngs[loIdx];
  const maxLng = lngs[hiIdx];

  const midLatRad = (((minLat + maxLat) / 2) * Math.PI) / 180;
  const cosLat = Math.max(0.2, Math.cos(midLatRad));

  const latSpan = maxLat - minLat || 0.001;
  const lngSpan = (maxLng - minLng) * cosLat || 0.001;
  const innerW = width - padding * 2;
  const innerH = height - padding * 2;
  const scale = Math.min(innerW / lngSpan, innerH / latSpan);

  const offsetX = padding + (innerW - lngSpan * scale) / 2;
  const offsetY = padding + (innerH - latSpan * scale) / 2;

  return decodedList.map(({ route, pts }) => {
    const d = pts
      .map(([lat, lng], idx) => {
        const x = offsetX + (lng - minLng) * cosLat * scale;
        const y = offsetY + (maxLat - lat) * scale;
        return `${idx === 0 ? 'M' : 'L'}${x.toFixed(2)},${y.toFixed(2)}`;
      })
      .join(' ');
    return {
      key: route.activityId,
      d,
    };
  });
}

/**
 * Computes a clean, non-overlapping concentric spider-web layout around (cx, cy)
 * while keeping the central face safe zone clear and respecting canvas bounds.
 * Returns { cx, cy, innerRadius, outerRadius, ringRadii, spokeAngles, items }.
 */
export function buildSpiderWebLayout(
  routes,
  width = 540,
  height = 960,
  cxPercent = 50,
  cyPercent = 38,
  safeRadiusPercent = 24,
  sizeMultiplier = 1,
  density = 'medium'
) {
  const cx = (cxPercent / 100) * width;
  const cy = (cyPercent / 100) * height;
  const minDim = Math.min(width, height);
  const safeRadiusPx = (safeRadiusPercent / 100) * minDim;

  const boxBase = 24 * sizeMultiplier;
  const margin = Math.max(22, Math.round(boxBase * 0.78));
  const innerRadius = safeRadiusPx + margin * 0.95;

  // Keep the web neatly inside the canvas horizontally and vertically
  const maxFitRadius = Math.min(cx, width - cx, cy, height - cy) - margin;
  const outerRadius = Math.max(innerRadius + 46, maxFitRadius);

  const spokeCount = 12;
  const spokeAngles = Array.from(
    { length: spokeCount },
    (_, i) => -Math.PI / 2 + (i * Math.PI * 2) / spokeCount
  );

  const valid = [];
  for (const r of routes) {
    const raw = decodePolyline(r.summaryPolyline);
    if (raw.length < 2) continue;
    valid.push({ route: r, pts: simplifyPoints(raw, 48) });
  }

  const targetRings =
    density === 'low' ? 2 : density === 'high' ? 4 : 3;
  const ringCount =
    valid.length > 0 && valid.length <= 10
      ? Math.min(2, targetRings)
      : targetRings;

  const ringRadii = Array.from({ length: ringCount }, (_, i) =>
    ringCount === 1
      ? (innerRadius + outerRadius) / 2
      : innerRadius + (i / (ringCount - 1)) * (outerRadius - innerRadius)
  );

  if (valid.length === 0) {
    return { cx, cy, innerRadius, outerRadius, ringRadii, spokeAngles, items: [] };
  }

  // Build non-overlapping symmetric slots per ring, staggered on odd rings
  const ringSlots = ringRadii.map((radius, rIdx) => {
    const minArc = boxBase * 1.32;
    const rawMax = Math.max(6, Math.floor((2 * Math.PI * radius) / minArc));
    // Snap slot count to an even number for crisp symmetry
    const slotCount = rawMax % 2 === 0 ? rawMax : Math.max(6, rawMax - 1);
    const angleOffset = rIdx % 2 === 1 ? Math.PI / slotCount : 0;

    const slots = [];
    for (let s = 0; s < slotCount; s++) {
      const angle = -Math.PI / 2 + angleOffset + (s * Math.PI * 2) / slotCount;
      const rx = cx + Math.cos(angle) * radius;
      const ry = cy + Math.sin(angle) * radius;
      if (rx >= margin && rx <= width - margin && ry >= margin && ry <= height - margin) {
        slots.push({ rx, ry, rIdx, ringProgress: ringCount > 1 ? rIdx / (ringCount - 1) : 0.5 });
      }
    }
    return slots;
  });

  const totalSlots = ringSlots.reduce((sum, s) => sum + s.length, 0);
  if (totalSlots === 0) {
    return { cx, cy, innerRadius, outerRadius, ringRadii, spokeAngles, items: [] };
  }

  // Evenly sample routes if there are more routes than clean non-overlapping slots
  const selected =
    valid.length <= totalSlots
      ? valid
      : Array.from({ length: totalSlots }, (_, i) => {
          const srcIdx = Math.min(
            valid.length - 1,
            Math.floor((i * valid.length) / totalSlots)
          );
          return valid[srcIdx];
        });

  // Distribute selected routes proportionally across rings so each ring is balanced
  const orderedSlots = [];
  if (selected.length < totalSlots) {
    let remaining = selected.length;
    const perRingCounts = ringSlots.map((slots, idx) => {
      if (idx === ringSlots.length - 1) return Math.min(slots.length, Math.max(0, remaining));
      const count = Math.min(
        slots.length,
        Math.round((slots.length / totalSlots) * selected.length)
      );
      remaining -= count;
      return count;
    });

    let deficit = selected.length - perRingCounts.reduce((a, b) => a + b, 0);
    for (let rIdx = 0; rIdx < ringSlots.length && deficit > 0; rIdx++) {
      const spare = ringSlots[rIdx].length - perRingCounts[rIdx];
      if (spare > 0) {
        const add = Math.min(spare, deficit);
        perRingCounts[rIdx] += add;
        deficit -= add;
      }
    }

    ringSlots.forEach((slots, rIdx) => {
      const take = Math.min(slots.length, Math.max(0, perRingCounts[rIdx]));
      for (let i = 0; i < take; i++) {
        const slotIdx = Math.floor((i * slots.length) / take);
        orderedSlots.push(slots[slotIdx]);
      }
    });
  } else {
    ringSlots.forEach((slots) => orderedSlots.push(...slots));
  }

  const items = selected.slice(0, orderedSlots.length).map(({ route, pts }, idx) => {
    const slot = orderedSlots[idx];
    let minLat = Infinity;
    let maxLat = -Infinity;
    let minLng = Infinity;
    let maxLng = -Infinity;
    for (const [lat, lng] of pts) {
      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
      if (lng < minLng) minLng = lng;
      if (lng > maxLng) maxLng = lng;
    }

    const midLatRad = (((minLat + maxLat) / 2) * Math.PI) / 180;
    const cosLat = Math.max(0.2, Math.cos(midLatRad));

    const latSpan = maxLat - minLat || 0.0001;
    const lngSpan = (maxLng - minLng) * cosLat || 0.0001;
    const boxSize = (22 + slot.ringProgress * 6) * sizeMultiplier;
    const scale = boxSize / Math.max(latSpan, lngSpan);

    const w = lngSpan * scale;
    const h = latSpan * scale;
    const ox = slot.rx - w / 2;
    const oy = slot.ry - h / 2;

    const d = pts
      .map(([lat, lng], pIdx) => {
        const x = ox + (lng - minLng) * cosLat * scale;
        const y = oy + (maxLat - lat) * scale;
        return `${pIdx === 0 ? 'M' : 'L'}${x.toFixed(2)},${y.toFixed(2)}`;
      })
      .join(' ');

    return {
      key: route.activityId || idx,
      d,
      rx: slot.rx,
      ry: slot.ry,
    };
  });

  return {
    cx,
    cy,
    innerRadius,
    outerRadius,
    ringRadii,
    spokeAngles,
    items,
  };
}

/**
 * Backwards-compatible wrapper returning the array of spider-web route items.
 */
export function buildSpiderWebRoutes(
  routes,
  width = 540,
  height = 960,
  cxPercent = 50,
  cyPercent = 38,
  safeRadiusPercent = 24,
  sizeMultiplier = 1,
  density = 'medium'
) {
  return buildSpiderWebLayout(
    routes,
    width,
    height,
    cxPercent,
    cyPercent,
    safeRadiusPercent,
    sizeMultiplier,
    density
  ).items;
}

export const DECORATIVE_FALLBACK_PATHS = [
  'M12,82 C26,64 20,42 42,36 C62,30 58,14 86,18',
  'M14,22 C35,20 34,54 54,54 C74,54 72,78 88,82',
  'M18,68 C32,76 48,40 62,48 C76,56 80,24 90,20',
  'M10,40 C28,18 52,22 60,48 C68,72 82,76 90,62',
];
