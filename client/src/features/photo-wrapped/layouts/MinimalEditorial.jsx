import { Flame } from 'lucide-react';
import { StatisticOverlay } from '../components/StatisticOverlay.jsx';

export function MinimalEditorial({ year, stats, customization }) {
  const showBranding = customization.showBranding !== false;
  const hours = Math.floor((stats.totalMovingTimeSeconds || 0) / 3600);

  return (
    <div className="relative z-20 w-full h-full flex flex-col justify-between p-7 select-none">
      {/* Top Editorial Headline */}
      <div className="flex items-start justify-between">
        <div>
          <p className="text-[10px] uppercase tracking-[0.26em] text-white/75 font-semibold">
            SEASON RECAP
          </p>
          <p className="font-display text-3xl font-bold tracking-tight mt-0.5">{year}</p>
        </div>
        <StatisticOverlay
          label="TOTAL DISTANCE"
          value={`${Number(stats.totalDistanceKm || 0).toLocaleString('en-US', {
            minimumFractionDigits: 1,
            maximumFractionDigits: 1,
          })} KM`}
          align="right"
          size="lg"
        />
      </div>

      {/* Central breathing room for portrait */}
      <div className="flex-1" />

      {/* Bottom Clean Strip */}
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-3 pt-3 border-t border-white/20">
          <StatisticOverlay label="ACTIVITIES" value={`${stats.totalActivities || 0}`} size="md" />
          <StatisticOverlay label="TIME" value={`${hours} HRS`} align="center" size="md" />
          <StatisticOverlay
            label="ELEVATION"
            value={`${Math.round(stats.totalElevationGain || 0).toLocaleString()} M`}
            align="right"
            size="md"
          />
        </div>

        {showBranding && (
          <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.22em] text-white/70 font-semibold">
            <span className="flex items-center gap-1.5">
              <Flame className="w-3 h-3 text-[#FC4C02]" />
              STRAVA RECAP
            </span>
            <span>{year}</span>
          </div>
        )}
      </div>
    </div>
  );
}
