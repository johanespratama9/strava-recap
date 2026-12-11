import { useId, useMemo } from 'react';
import {
  DECORATIVE_FALLBACK_PATHS,
  buildSharedOverlayPaths,
  buildSpiderWebLayout,
  polylineToSvgPath,
} from '../utils/polyline.js';
import { formatRouteMetrics } from '../utils/formatPosterStats.js';

const COLLAGE_SLOTS = [
  { top: '9%', left: '4%', baseSize: 64, rotate: -10 },
  { top: '11%', right: '4%', baseSize: 60, rotate: 14 },
  { top: '28%', left: '3%', baseSize: 52, rotate: 7 },
  { top: '29%', right: '3%', baseSize: 54, rotate: -12 },
  { top: '48%', left: '3%', baseSize: 56, rotate: 11 },
  { top: '49%', right: '3%', baseSize: 56, rotate: -9 },
  { bottom: '20%', left: '4%', baseSize: 62, rotate: 13 },
  { bottom: '20%', right: '4%', baseSize: 62, rotate: -11 },
  { top: '6%', left: '42%', baseSize: 48, rotate: 5 },
  { bottom: '14%', left: '43%', baseSize: 50, rotate: -6 },
];

const COLLECTION_SLOTS = [
  { top: '15%', left: '4%' },
  { top: '15%', right: '4%' },
  { bottom: '21%', left: '4%' },
  { bottom: '21%', right: '4%' },
];

export function filterRoutesByActivity(routes = [], activityFilter = 'all') {
  if (!activityFilter || activityFilter === 'all') return routes;
  return routes.filter((r) => r.filterGroup === activityFilter);
}

export function RouteDecoration({
  routes = [],
  customization = {},
  canvasWidth = 540,
  canvasHeight = 960,
}) {
  const maskId = useId().replace(/:/g, '');
  const {
    showRoutes = true,
    routeMode = 'spider-web',
    activityFilter = 'all',
    routeColor = '#FC4C02',
    routeOpacity = 80,
    routeDensity = 'medium',
    routeSize = 'md',
    routeRotation = true,
    safeX = 50,
    safeY = 38,
    safeRadius = 24,
  } = customization;

  const filteredRoutes = useMemo(
    () => filterRoutesByActivity(routes, activityFilter),
    [routes, activityFilter]
  );

  const sizeMultiplier = routeSize === 'sm' ? 0.78 : routeSize === 'lg' ? 1.24 : 1;

  const spiderWeb = useMemo(() => {
    if (routeMode !== 'spider-web') return null;
    return buildSpiderWebLayout(
      filteredRoutes,
      canvasWidth,
      canvasHeight,
      safeX,
      safeY,
      safeRadius,
      sizeMultiplier,
      routeDensity
    );
  }, [
    filteredRoutes,
    routeMode,
    canvasWidth,
    canvasHeight,
    safeX,
    safeY,
    safeRadius,
    sizeMultiplier,
    routeDensity,
  ]);

  const collagePaths = useMemo(() => {
    if (routeMode !== 'collage' && routeMode !== 'collection') return [];
    const decoded = filteredRoutes
      .map((r) => ({
        key: r.activityId || r.name,
        d: polylineToSvgPath(r.summaryPolyline, 200, 200, 16),
        route: r,
        isReal: true,
      }))
      .filter((item) => Boolean(item.d));

    if (decoded.length > 0) return decoded;
    if (activityFilter !== 'all') return [];

    return DECORATIVE_FALLBACK_PATHS.map((d, idx) => ({
      key: `decor-${idx}`,
      d,
      route: null,
      isReal: false,
    }));
  }, [filteredRoutes, activityFilter, routeMode]);

  const overlayPaths = useMemo(() => {
    if (routeMode !== 'overlay') return [];
    return buildSharedOverlayPaths(filteredRoutes, canvasWidth, canvasHeight, 24);
  }, [filteredRoutes, routeMode, canvasWidth, canvasHeight]);

  if (!showRoutes) return null;

  const opacity = Math.max(0.15, Math.min(1, (routeOpacity ?? 80) / 100));
  const minDim = Math.min(canvasWidth, canvasHeight);
  const cx = (safeX / 100) * canvasWidth;
  const cy = (safeY / 100) * canvasHeight;
  const rSafe = (safeRadius / 100) * minDim;

  // MODE 1: RADIAL SPIDER-WEB (SYMMETRIC CONCENTRIC RINGS + FACE SAFE CENTER)
  if (routeMode === 'spider-web' && spiderWeb) {
    const { ringRadii, spokeAngles, innerRadius, outerRadius, items } = spiderWeb;
    const innerBound = Math.max(rSafe + 4, innerRadius - 12);
    const outerBound = outerRadius + 16;

    return (
      <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
        <svg
          viewBox={`0 0 ${canvasWidth} ${canvasHeight}`}
          preserveAspectRatio="xMidYMid meet"
          className="w-full h-full"
        >
          <defs>
            <radialGradient id={`${maskId}-grad`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="black" />
              <stop offset="82%" stopColor="black" />
              <stop offset="100%" stopColor="white" />
            </radialGradient>
            <mask id={maskId}>
              <rect width={canvasWidth} height={canvasHeight} fill="white" />
              <circle cx={cx} cy={cy} r={rSafe * 1.12} fill={`url(#${maskId}-grad)`} />
            </mask>
          </defs>

          <g mask={`url(#${maskId})`}>
            {/* Inner Safe Boundary Ring */}
            <circle
              cx={cx}
              cy={cy}
              r={innerBound}
              fill="none"
              stroke={routeColor}
              strokeWidth="0.9"
              strokeOpacity={opacity * 0.35}
            />

            {/* Exact Concentric Spider-Web Rings aligned with route centers */}
            {ringRadii.map((r, i) => (
              <circle
                key={`ring-${i}`}
                cx={cx}
                cy={cy}
                r={r}
                fill="none"
                stroke={routeColor}
                strokeWidth="0.8"
                strokeDasharray="3 5"
                strokeOpacity={opacity * 0.28}
              />
            ))}

            {/* Outer Boundary Ring */}
            <circle
              cx={cx}
              cy={cy}
              r={outerBound}
              fill="none"
              stroke={routeColor}
              strokeWidth="0.7"
              strokeDasharray="2 6"
              strokeOpacity={opacity * 0.2}
            />

            {/* 12 Symmetric Radial Spokes */}
            {spokeAngles.map((ang, i) => (
              <line
                key={`spoke-${i}`}
                x1={cx + Math.cos(ang) * innerBound}
                y1={cy + Math.sin(ang) * innerBound}
                x2={cx + Math.cos(ang) * outerBound}
                y2={cy + Math.sin(ang) * outerBound}
                stroke={routeColor}
                strokeWidth="0.7"
                strokeOpacity={opacity * 0.22}
              />
            ))}

            {/* Subtle Geometric Nodes at Ring/Spoke Intersections */}
            {ringRadii.map((r, rIdx) =>
              spokeAngles.map((ang, sIdx) => (
                <circle
                  key={`node-${rIdx}-${sIdx}`}
                  cx={cx + Math.cos(ang) * r}
                  cy={cy + Math.sin(ang) * r}
                  r="1.2"
                  fill={routeColor}
                  fillOpacity={opacity * 0.32}
                />
              ))
            )}

            {/* Non-overlapping GPS Routes symmetrically placed on the web */}
            <g style={{ filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.65))' }}>
              {items.map((item) => (
                <path
                  key={item.key}
                  d={item.d}
                  fill="none"
                  stroke={routeColor}
                  strokeWidth="1.4"
                  strokeOpacity={opacity * 0.88}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              ))}
            </g>
          </g>
        </svg>
      </div>
    );
  }

  // MODE 2: FULL YEAR ROUTE OVERLAY (ALL ROUTES + FACE SAFE CENTER)
  if (routeMode === 'overlay') {
    const strokeAlpha = Math.max(0.18, Math.min(0.65, opacity * 0.55));
    return (
      <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
        <svg
          viewBox={`0 0 ${canvasWidth} ${canvasHeight}`}
          preserveAspectRatio="xMidYMid meet"
          className="w-full h-full"
        >
          <defs>
            <radialGradient id={`${maskId}-grad`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="black" />
              <stop offset="78%" stopColor="black" />
              <stop offset="100%" stopColor="white" />
            </radialGradient>
            <mask id={maskId}>
              <rect width={canvasWidth} height={canvasHeight} fill="white" />
              <circle cx={cx} cy={cy} r={rSafe * 1.18} fill={`url(#${maskId}-grad)`} />
            </mask>
          </defs>

          <g mask={`url(#${maskId})`} style={{ filter: `drop-shadow(0 0 6px ${routeColor}35)` }}>
            {overlayPaths.map((item) => (
              <path
                key={item.key}
                d={item.d}
                fill="none"
                stroke={routeColor}
                strokeWidth="1.8"
                strokeOpacity={strokeAlpha}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ))}
          </g>
        </svg>
      </div>
    );
  }

  // MODE 3: INDIVIDUAL ROUTE COLLECTION (STRAVA-STYLE MINI MAPS WITH PACE & DISTANCE)
  if (routeMode === 'collection') {
    const maxCards = routeDensity === 'low' ? 2 : 4;
    const items = collagePaths.filter((p) => p.isReal && p.route).slice(0, maxCards);
    if (items.length === 0) return null;
    const cardWidthClass =
      routeSize === 'sm' ? 'w-24' : routeSize === 'lg' ? 'w-32' : 'w-28';
    const svgSizeClass =
      routeSize === 'sm' ? 'w-10 h-10' : routeSize === 'lg' ? 'w-14 h-14' : 'w-12 h-12';

    return (
      <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
        {items.map((item, idx) => {
          const slot = COLLECTION_SLOTS[idx];
          if (!slot) return null;
          const dateLabel = item.route.startDateLocal
            ? new Date(item.route.startDateLocal).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                timeZone: 'UTC',
              })
            : '';
          const { distanceLabel, paceLabel, isRide } = formatRouteMetrics(item.route);

          return (
            <div
              key={item.key}
              style={{
                position: 'absolute',
                top: slot.top,
                bottom: slot.bottom,
                left: slot.left,
                right: slot.right,
                opacity,
              }}
              className={`${cardWidthClass} rounded-xl bg-black/60 backdrop-blur-md border border-white/15 px-2.5 py-2 flex flex-col items-center gap-1.5 shadow-lg`}
            >
              <div className="w-full flex items-center justify-between text-[7.5px] font-semibold uppercase tracking-wider text-white/65">
                <span className="truncate">{item.route.sportType}</span>
                {dateLabel && <span className="shrink-0">{dateLabel}</span>}
              </div>

              <svg
                viewBox="0 0 200 200"
                className={svgSizeClass}
                style={{ filter: `drop-shadow(0 0 4px ${routeColor}45)` }}
              >
                <path
                  d={item.d}
                  fill="none"
                  stroke={routeColor}
                  strokeWidth="3.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>

              <div className="w-full grid grid-cols-2 gap-1 pt-1.5 border-t border-white/15 text-center">
                <div>
                  <p className="text-[7px] uppercase tracking-wider text-white/55 leading-none">
                    Dist
                  </p>
                  <p className="text-[9.5px] font-bold text-white tabular-nums leading-tight mt-0.5">
                    {distanceLabel}
                  </p>
                </div>
                <div>
                  <p className="text-[7px] uppercase tracking-wider text-white/55 leading-none">
                    {isRide ? 'Speed' : 'Pace'}
                  </p>
                  <p className="text-[9.5px] font-bold text-white tabular-nums leading-tight mt-0.5">
                    {paceLabel || '—'}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  // MODE 4: ANNUAL ROUTE COLLAGE
  const slotCount = routeDensity === 'low' ? 4 : routeDensity === 'high' ? 10 : 6;
  return (
    <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
      {COLLAGE_SLOTS.slice(0, slotCount).map((slot, idx) => {
        const route = collagePaths[idx % Math.max(1, collagePaths.length)];
        if (!route) return null;
        const sizePx = Math.round(slot.baseSize * sizeMultiplier);
        const deg = routeRotation ? slot.rotate : 0;
        return (
          <svg
            key={`${route.key}-${idx}`}
            viewBox={route.isReal ? '0 0 200 200' : '0 0 100 100'}
            style={{
              position: 'absolute',
              top: slot.top,
              bottom: slot.bottom,
              left: slot.left,
              right: slot.right,
              width: `${sizePx}px`,
              height: `${sizePx}px`,
              transform: `rotate(${deg}deg)`,
              opacity: opacity * 0.85,
            }}
          >
            <path
              d={route.d}
              fill="none"
              stroke={routeColor}
              strokeWidth={route.isReal ? '3.4' : '4.2'}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        );
      })}
    </div>
  );
}
