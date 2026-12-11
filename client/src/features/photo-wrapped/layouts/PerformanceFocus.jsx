import { Flame } from 'lucide-react';
import { StatisticOverlay } from '../components/StatisticOverlay.jsx';
import { formatPaceFromSeconds } from '../utils/formatPosterStats.js';

export function PerformanceFocus({ year, stats, customization }) {
  const showBranding = customization.showBranding !== false;
  const hours = Math.floor((stats.totalMovingTimeSeconds || 0) / 3600);
  const paceStr = formatPaceFromSeconds(stats.averageRunPaceSecPerKm);

  return (
    <div className="relative z-20 w-full h-full flex flex-col justify-between p-6 select-none">
      {/* Top Hero Stat */}
      <div className="space-y-1">
        <span className="inline-block px-2.5 py-0.5 rounded bg-[#FC4C02] text-[10px] font-bold uppercase tracking-[0.2em] text-white">
          {year} PERFORMANCE
        </span>
        <p className="font-display text-5xl font-bold tracking-tight leading-none tabular-nums drop-shadow-[0_3px_14px_rgba(0,0,0,0.85)]">
          {Number(stats.totalDistanceKm || 0).toLocaleString('en-US', {
            minimumFractionDigits: 1,
            maximumFractionDigits: 1,
          })}{' '}
          <span className="text-2xl text-[#FC4C02]">KM</span>
        </p>
      </div>

      {/* Central breathing room */}
      <div className="flex-1" />

      {/* Bottom Performance Grid */}
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-3 rounded-2xl bg-black/45 backdrop-blur-sm border border-white/15 p-4">
          <StatisticOverlay label="ACTIVITIES" value={`${stats.totalActivities || 0}`} size="md" />
          <StatisticOverlay
            label="MOVING TIME"
            value={`${hours} HOURS`}
            align="right"
            size="md"
          />
          <StatisticOverlay
            label="ELEVATION GAIN"
            value={`${Math.round(stats.totalElevationGain || 0).toLocaleString()} M`}
            size="sm"
          />
          {paceStr ? (
            <StatisticOverlay label="AVG RUN PACE" value={paceStr} align="right" size="sm" />
          ) : stats.longestActivity ? (
            <StatisticOverlay
              label="LONGEST"
              value={`${stats.longestActivity.distanceKm} KM`}
              align="right"
              size="sm"
            />
          ) : (
            <StatisticOverlay
              label="ACTIVE DAYS"
              value={`${stats.activeDays || 0}`}
              align="right"
              size="sm"
            />
          )}
        </div>

        {showBranding && (
          <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.2em] text-white/75 font-semibold">
            <span className="flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5 text-[#FC4C02]" />
              STRAVA RECAP {year}
            </span>
            <span>EVERY MILE HAS A STORY</span>
          </div>
        )}
      </div>
    </div>
  );
}
