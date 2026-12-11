import { useMemo } from 'react';
import { Flame } from 'lucide-react';
import {
  buildSharedOverlayPaths,
  polylineToSvgPath,
} from '../../photo-wrapped/utils/polyline.js';
import { formatRouteMetrics } from '../../photo-wrapped/utils/formatPosterStats.js';

export function MapsReportCanvas({
  title,
  periodLabel,
  routes = [],
  summary = {},
  monthlyRecap = null,
  yearlyExtras = null,
  mapStyle = 'grid',
  routeColor = '#FC4C02',
  showBranding = true,
  canvasWidth = 540,
  canvasHeight = 960,
}) {
  const isCompact = canvasHeight <= 560;
  const isMedium = canvasHeight > 560 && canvasHeight <= 700;

  const gridItems = useMemo(() => {
    if (mapStyle !== 'grid') return [];
    const ordered = [...routes].sort((a, b) => {
      const ta = a.startDateLocal ? new Date(a.startDateLocal).getTime() : 0;
      const tb = b.startDateLocal ? new Date(b.startDateLocal).getTime() : 0;
      return ta - tb;
    });
    return ordered
      .map((r, idx) => {
        const d = polylineToSvgPath(r.summaryPolyline, 200, 200, 16);
        if (!d) return null;
        const { distanceLabel, paceLabel, isRide } = formatRouteMetrics(r);
        const dateLabel = r.startDateLocal
          ? new Date(r.startDateLocal).toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
              timeZone: 'UTC',
            })
          : '';
        return {
          key: r.activityId || idx,
          d,
          name: r.name,
          sportType: r.sportType,
          dateLabel,
          distanceLabel,
          paceLabel,
          isRide,
        };
      })
      .filter(Boolean);
  }, [routes, mapStyle]);

  const gridLayout = useMemo(() => {
    const total = gridItems.length;
    if (total === 0) {
      return { cols: 3, gap: 8, tileH: 100, mode: 'full' };
    }
    const innerW = canvasWidth - (isCompact ? 32 : 48);
    const availH = isCompact
      ? yearlyExtras
        ? 250
        : 295
      : isMedium
        ? yearlyExtras
          ? 345
          : 390
        : yearlyExtras
          ? 600
          : 645;

    let cols;
    if (total <= 4) {
      cols = 2;
    } else if (total <= 12) {
      cols = isCompact ? 4 : 3;
    } else {
      cols = Math.max(4, Math.min(18, Math.ceil(Math.sqrt(total * (innerW / availH)))));
    }

    const gap = total > 48 ? 3 : total > 20 ? 5 : 8;
    const rows = Math.ceil(total / cols);
    const tileH = Math.max(20, Math.floor((availH - (rows - 1) * gap) / rows));
    const mode = tileH >= 90 ? 'full' : tileH >= 52 ? 'compact' : 'micro';
    return { cols, gap, tileH, mode };
  }, [gridItems.length, canvasWidth, isCompact, isMedium, yearlyExtras]);

  const overlayW = canvasWidth - 48;
  const overlayH = isCompact
    ? monthlyRecap
      ? 200
      : 250
    : isMedium
      ? monthlyRecap
        ? 290
        : 350
      : monthlyRecap
        ? 450
        : 540;

  const overlayPaths = useMemo(() => {
    if (mapStyle !== 'overlay') return [];
    return buildSharedOverlayPaths(routes, overlayW, overlayH, 18);
  }, [routes, mapStyle, overlayW, overlayH]);

  const monthCards = useMemo(() => {
    if (mapStyle !== 'months' || !Array.isArray(monthlyRecap)) return [];
    let peakIdx = -1;
    let peakDist = 0;
    for (const m of monthlyRecap) {
      const d = Number(m.summary?.totalDistanceKm || 0);
      if (d > peakDist) {
        peakDist = d;
        peakIdx = m.monthIdx;
      }
    }
    return monthlyRecap.map((m) => ({
      monthIdx: m.monthIdx,
      short: m.short,
      count: m.routes.length,
      distanceKm: Number(m.summary?.totalDistanceKm || 0),
      avgPaceLabel: m.summary?.avgPaceLabel || null,
      isPeak: m.monthIdx === peakIdx && peakDist > 0,
      paths: m.routes.length > 0 ? buildSharedOverlayPaths(m.routes, 120, 120, 10) : [],
    }));
  }, [mapStyle, monthlyRecap]);

  const maxMonthDist = useMemo(() => {
    if (!Array.isArray(monthlyRecap)) return 1;
    return Math.max(
      1,
      ...monthlyRecap.map((m) => Number(m.summary?.totalDistanceKm || 0))
    );
  }, [monthlyRecap]);

  return (
    <div
      className={`relative w-full h-full bg-[#090909] text-white overflow-hidden flex flex-col justify-between select-none ${
        isCompact ? 'p-4' : 'p-6'
      }`}
    >
      {/* Subtle Background Grid */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
          backgroundSize: '32px 32px',
        }}
      />

      {/* TOP HEADER: Avg Pace & Elevation above/with Title & Month Name */}
      <div className="relative z-10 space-y-3">
        <div className="grid grid-cols-2 gap-2.5 rounded-xl bg-[#141414]/90 border border-zinc-800 px-3.5 py-2.5">
          <div>
            <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-zinc-400">
              {summary.isRideOnly ? 'AVG SPEED' : 'AVG PACE'}
            </p>
            <p className="font-display text-lg font-bold text-[#FC4C02] tabular-nums leading-tight mt-0.5">
              {summary.avgPaceLabel || '—'}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-zinc-400">
              ELEVATION GAIN
            </p>
            <p className="font-display text-lg font-bold text-white tabular-nums leading-tight mt-0.5">
              {Math.round(summary.totalElevationGain || 0).toLocaleString('en-US')} M
            </p>
          </div>
        </div>

        <div className="flex items-end justify-between gap-3 border-b border-zinc-800/90 pb-2.5">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#FC4C02]">
              {title}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight uppercase leading-none mt-1">
              {periodLabel}
            </h2>
          </div>
          <div className="text-right">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
              ACTIVITIES
            </p>
            <p className="font-display text-xl font-bold tabular-nums text-white leading-tight">
              {summary.totalActivities || 0}
            </p>
          </div>
        </div>
      </div>

      {/* CENTER: GPS Maps (12-Month Recap OR Grid OR Combined Overlay) */}
      <div className={`relative z-10 flex-1 flex flex-col justify-center min-h-0 ${isCompact ? 'my-2' : 'my-3'}`}>
        {routes.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-800 bg-[#141414]/60 p-8 text-center">
            <p className="text-sm text-zinc-400">No GPS routes found for this period.</p>
          </div>
        ) : mapStyle === 'months' && monthCards.length === 12 ? (
          <div
            className={`grid ${
              isCompact || isMedium ? 'grid-cols-4 gap-1.5' : 'grid-cols-3 gap-2'
            }`}
          >
            {monthCards.map((m) => (
              <div
                key={m.monthIdx}
                className={`rounded-xl border flex flex-col items-center justify-between ${
                  isCompact ? 'p-1.5' : isMedium ? 'p-2' : 'p-2.5'
                } ${
                  m.isPeak
                    ? 'border-[#FC4C02]/60 bg-[#191412]/95'
                    : m.count > 0
                      ? 'border-zinc-800/90 bg-[#141414]/90'
                      : 'border-zinc-800/40 bg-[#111111]/60 opacity-60'
                }`}
              >
                <div className="w-full flex items-center justify-between text-[8px] font-bold uppercase tracking-wider">
                  <span className={m.isPeak ? 'text-[#FC4C02]' : 'text-zinc-300'}>{m.short}</span>
                  <span className="text-zinc-500 tabular-nums">{m.count > 0 ? `${m.count}` : '—'}</span>
                </div>

                {m.paths.length > 0 ? (
                  <svg
                    viewBox="0 0 120 120"
                    className={isCompact ? 'w-9 h-9' : isMedium ? 'w-12 h-12' : 'w-14 h-14'}
                    style={{ filter: `drop-shadow(0 0 4px ${routeColor}40)` }}
                  >
                    {m.paths.map((p) => (
                      <path
                        key={p.key}
                        d={p.d}
                        fill="none"
                        stroke={routeColor}
                        strokeWidth="2.4"
                        strokeOpacity="0.88"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    ))}
                  </svg>
                ) : (
                  <div
                    className={`flex items-center justify-center ${
                      isCompact ? 'w-9 h-9' : isMedium ? 'w-12 h-12' : 'w-14 h-14'
                    }`}
                  >
                    <span className="w-4 h-[1px] bg-zinc-700" />
                  </div>
                )}

                <div className="w-full pt-1 border-t border-zinc-800/80 flex items-baseline justify-between gap-1">
                  <span className="text-[9px] font-bold text-white tabular-nums truncate">
                    {m.count > 0
                      ? `${m.distanceKm >= 100 ? m.distanceKm.toFixed(0) : m.distanceKm.toFixed(1)} km`
                      : '0 km'}
                  </span>
                  {!isCompact && m.avgPaceLabel && (
                    <span className="text-[7.5px] font-semibold text-[#FC4C02] tabular-nums truncate">
                      {m.avgPaceLabel.replace(' /km', '').replace(' km/h', '')}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : mapStyle === 'overlay' ? (
          <div className="space-y-2">
            <div className="relative rounded-2xl border border-zinc-800 bg-[#121212]/90 p-3 flex items-center justify-center overflow-hidden">
              <svg
                viewBox={`0 0 ${overlayW} ${overlayH}`}
                className="w-full h-full max-h-full"
                style={{ filter: `drop-shadow(0 0 8px ${routeColor}40)` }}
              >
                {overlayPaths.map((item) => (
                  <path
                    key={item.key}
                    d={item.d}
                    fill="none"
                    stroke={routeColor}
                    strokeWidth="1.5"
                    strokeOpacity="0.82"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                ))}
              </svg>
            </div>
            {Array.isArray(monthlyRecap) && (
              <div className="rounded-xl border border-zinc-800/90 bg-[#141414]/90 px-3 py-2">
                <div className="grid grid-cols-12 gap-1 items-end h-8">
                  {monthlyRecap.map((m) => {
                    const dist = Number(m.summary?.totalDistanceKm || 0);
                    const pct = dist > 0 ? Math.max(12, Math.round((dist / maxMonthDist) * 100)) : 4;
                    return (
                      <div key={m.monthIdx} className="flex flex-col items-center justify-end h-full gap-0.5">
                        <div
                          className="w-full rounded-t-sm transition-all"
                          style={{
                            height: `${pct}%`,
                            backgroundColor: dist > 0 ? routeColor : '#27272a',
                            opacity: dist > 0 ? 0.9 : 0.5,
                          }}
                        />
                      </div>
                    );
                  })}
                </div>
                <div className="grid grid-cols-12 gap-1 mt-1 text-center text-[7px] font-bold text-zinc-500">
                  {monthlyRecap.map((m) => (
                    <span key={m.monthIdx}>{m.short[0]}</span>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div
            className="grid w-full"
            style={{
              gridTemplateColumns: `repeat(${gridLayout.cols}, minmax(0, 1fr))`,
              gap: `${gridLayout.gap}px`,
            }}
          >
            {gridItems.map((item) => {
              if (gridLayout.mode === 'micro') {
                return (
                  <div
                    key={item.key}
                    style={{ height: `${gridLayout.tileH}px` }}
                    className="rounded-md border border-zinc-800/80 bg-[#141414]/90 p-1 flex items-center justify-center overflow-hidden"
                  >
                    <svg
                      viewBox="0 0 200 200"
                      className="w-full h-full"
                      style={{ filter: `drop-shadow(0 0 2px ${routeColor}40)` }}
                    >
                      <path
                        d={item.d}
                        fill="none"
                        stroke={routeColor}
                        strokeWidth="4.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>
                );
              }

              if (gridLayout.mode === 'compact') {
                return (
                  <div
                    key={item.key}
                    style={{ height: `${gridLayout.tileH}px` }}
                    className="rounded-lg border border-zinc-800/90 bg-[#141414]/90 p-1.5 flex flex-col items-center justify-between overflow-hidden"
                  >
                    <svg
                      viewBox="0 0 200 200"
                      className="w-full flex-1 min-h-0"
                      style={{ filter: `drop-shadow(0 0 3px ${routeColor}40)` }}
                    >
                      <path
                        d={item.d}
                        fill="none"
                        stroke={routeColor}
                        strokeWidth="3.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                    <p className="text-[8px] font-bold text-zinc-200 tabular-nums leading-none pt-1 truncate w-full text-center">
                      {item.distanceLabel}
                    </p>
                  </div>
                );
              }

              return (
                <div
                  key={item.key}
                  className="rounded-xl border border-zinc-800/90 bg-[#141414]/90 p-2.5 flex flex-col items-center justify-between gap-1.5"
                >
                  <div className="w-full flex items-center justify-between text-[8px] font-semibold uppercase tracking-wider text-zinc-400">
                    <span className="truncate">{item.sportType}</span>
                    {item.dateLabel && <span className="shrink-0">{item.dateLabel}</span>}
                  </div>

                  <svg
                    viewBox="0 0 200 200"
                    className={isCompact ? 'w-12 h-12' : 'w-14 h-14'}
                    style={{ filter: `drop-shadow(0 0 4px ${routeColor}40)` }}
                  >
                    <path
                      d={item.d}
                      fill="none"
                      stroke={routeColor}
                      strokeWidth="3.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>

                  {/* Pace & Distance below each mini map */}
                  <div className="w-full grid grid-cols-2 gap-1 pt-1.5 border-t border-zinc-800 text-center">
                    <div>
                      <p className="text-[7px] uppercase tracking-wider text-zinc-500 leading-none">
                        Jarak
                      </p>
                      <p className="text-[9.5px] font-bold text-white tabular-nums leading-tight mt-0.5">
                        {item.distanceLabel}
                      </p>
                    </div>
                    <div>
                      <p className="text-[7px] uppercase tracking-wider text-zinc-500 leading-none">
                        {item.isRide ? 'Speed' : 'Pace'}
                      </p>
                      <p className="text-[9.5px] font-bold text-[#FC4C02] tabular-nums leading-tight mt-0.5">
                        {item.paceLabel || '—'}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* BOTTOM SUMMARY: Pace & Jarak below the maps */}
      <div className={`relative z-10 ${isCompact ? 'space-y-1.5' : 'space-y-2.5'}`}>
        <div
          className={`rounded-xl bg-[#141414]/95 border border-zinc-800 ${
            isCompact ? 'px-3 py-2' : 'px-4 py-3'
          }`}
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-zinc-400">
                TOTAL JARAK
              </p>
              <p
                className={`font-display font-bold text-white tabular-nums leading-tight mt-0.5 ${
                  isCompact ? 'text-xl' : 'text-2xl'
                }`}
              >
                {Number(summary.totalDistanceKm || 0).toLocaleString('en-US', {
                  minimumFractionDigits: 1,
                  maximumFractionDigits: 1,
                })}{' '}
                <span className="text-sm text-[#FC4C02]">KM</span>
              </p>
            </div>
            <div className="text-right">
              <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-zinc-400">
                {summary.isRideOnly ? 'AVG SPEED' : 'PACE'}
              </p>
              <p
                className={`font-display font-bold text-white tabular-nums leading-tight mt-0.5 ${
                  isCompact ? 'text-xl' : 'text-2xl'
                }`}
              >
                {summary.avgPaceLabel || '—'}
              </p>
            </div>
          </div>

          {yearlyExtras && (
            <div className="grid grid-cols-3 gap-2 pt-2 mt-2 border-t border-zinc-800/80 text-[9px]">
              <div>
                <p className="uppercase tracking-wider text-zinc-500">ACTIVE</p>
                <p className="font-bold text-white tabular-nums">
                  {yearlyExtras.activeMonthsCount}/12 BLN
                </p>
              </div>
              <div className="text-center">
                <p className="uppercase tracking-wider text-zinc-500">TIME</p>
                <p className="font-bold text-white tabular-nums">
                  {yearlyExtras.movingTimeLabel}
                </p>
              </div>
              <div className="text-right">
                <p className="uppercase tracking-wider text-zinc-500">LONGEST</p>
                <p className="font-bold text-[#FC4C02] tabular-nums">
                  {yearlyExtras.longestRoute
                    ? `${Number(yearlyExtras.longestRoute.distanceKm).toFixed(1)} KM`
                    : '—'}
                </p>
              </div>
            </div>
          )}
        </div>

        {showBranding && (
          <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.2em] text-zinc-400">
            <span className="flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5 text-[#FC4C02]" />
              STRAVA MAPS REPORT
            </span>
            <span>{periodLabel}</span>
          </div>
        )}
      </div>
    </div>
  );
}
