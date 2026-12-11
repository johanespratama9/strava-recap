import { Flame } from 'lucide-react';
import { StatisticOverlay } from '../components/StatisticOverlay.jsx';
import { formatPaceFromSeconds } from '../utils/formatPosterStats.js';

export function ClassicCollage({ year, stats, records, routeStats, customization }) {
  const showBranding = customization.showBranding !== false;
  const density = customization.density || 'standard';
  const hours = Math.floor((stats.totalMovingTimeSeconds || 0) / 3600);
  const paceStr = formatPaceFromSeconds(stats.averageRunPaceSecPerKm);
  const topRecord = records?.[0];

  return (
    <div className="relative z-20 w-full h-full flex flex-col justify-between p-6 select-none">
      {/* Top Perimeter */}
      <div className="flex items-start justify-between gap-4">
        <StatisticOverlay
          label="TOTAL DISTANCE"
          value={`${Number(stats.totalDistanceKm || 0).toLocaleString('en-US', {
            minimumFractionDigits: 1,
            maximumFractionDigits: 1,
          })} KM`}
          size="xl"
        />
        <StatisticOverlay
          label="ACTIVITIES"
          value={`${stats.totalActivities || 0}`}
          sublabel={`${stats.activeDays || 0} ACTIVE DAYS`}
          align="right"
          size="lg"
        />
      </div>

      {/* Middle Side Edges (Central Subject/Face Zone Reserved) */}
      <div className="flex items-center justify-between gap-4 my-auto py-8">
        <div className="space-y-5 max-w-[36%]">
          <StatisticOverlay
            label="MOVING TIME"
            value={`${hours} HRS`}
            size="md"
          />
          {density !== 'minimal' && (
            <StatisticOverlay
              label="ELEVATION"
              value={`${Math.round(stats.totalElevationGain || 0).toLocaleString()} M`}
              size="md"
            />
          )}
        </div>

        {/* Center Safe Zone */}
        <div className="flex-1" />

        <div className="space-y-5 max-w-[36%] flex flex-col items-end">
          {paceStr && (
            <StatisticOverlay label="AVG RUN PACE" value={paceStr} align="right" size="md" />
          )}
          {density !== 'minimal' && stats.longestActivity && (
            <StatisticOverlay
              label="LONGEST"
              value={`${stats.longestActivity.distanceKm} KM`}
              align="right"
              size="md"
            />
          )}
        </div>
      </div>

      {/* Bottom Perimeter */}
      <div className="space-y-3">
        <div className="flex items-end justify-between gap-4">
          {stats.mostActiveMonthDetail ? (
            <StatisticOverlay
              label="PEAK MONTH"
              value={stats.mostActiveMonthDetail.label.toUpperCase()}
              sublabel={`${stats.mostActiveMonthDetail.distanceKm} KM`}
              size="sm"
            />
          ) : (
            <div />
          )}

          {density === 'dense' && topRecord ? (
            <StatisticOverlay
              label="TOP RECORD"
              value={topRecord.activityName}
              sublabel={topRecord.label}
              align="right"
              size="sm"
            />
          ) : (
            <StatisticOverlay
              label="AVG / SESSION"
              value={`${stats.averageDistanceKm || 0} KM`}
              align="right"
              size="sm"
            />
          )}
        </div>

        {showBranding && (
          <div className="flex items-center justify-between pt-2.5 border-t border-white/20 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/80">
            <span className="flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5 text-[#FC4C02]" />
              STRAVA RECAP {year}
              {routeStats?.totalGpsActivities > 0 ? ` • ${routeStats.totalGpsActivities} ROUTES` : ''}
            </span>
            <span>EVERY ROUTE TELLS A STORY.</span>
          </div>
        )}
      </div>
    </div>
  );
}
