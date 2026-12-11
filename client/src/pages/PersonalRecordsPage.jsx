import { useEffect, useState } from 'react';
import { Award, Bike, Footprints, Info, Trophy } from 'lucide-react';
import { api } from '../services/api.js';
import { AppLayout } from '../layouts/AppLayout.jsx';
import { useToast } from '../components/Toast.jsx';
import { DashboardSkeleton } from '../components/Skeleton.jsx';
import { formatDateShort, formatRecordValue } from '../utils/formatters.js';

export function PersonalRecordsPage() {
  const { showToast } = useToast();
  const [year, setYear] = useState(2026);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get(`/analytics/personal-records?year=${year}`)
      .then((res) => {
        if (active) setData(res.data?.data || null);
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [year, showToast]);

  const records = data?.records || [];
  const runRecords = records.filter((r) => r.activityType === 'Run');
  const rideRecords = records.filter((r) => r.activityType === 'Ride');
  const generalRecords = records.filter((r) => r.activityType === 'General');

  const renderSection = (title, Icon, items) => (
    <section className="space-y-4">
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-lg bg-[#FC4C02]/15 text-[#FC4C02] flex items-center justify-center">
          <Icon className="w-4 h-4" />
        </div>
        <h2 className="font-display text-xl font-bold">{title}</h2>
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-zinc-800/80 bg-[#141414] p-6 text-sm text-zinc-400">
          No verifiable records in this category for {year}.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((rec) => (
            <div
              key={rec.category}
              className="rounded-2xl border border-zinc-800/80 bg-[#141414] p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                    {rec.label}
                  </span>
                  {rec.isEstimate && (
                    <span
                      title="Calculated from full-activity moving pace on runs covering at least this distance"
                      className="px-2 py-0.5 rounded-full bg-zinc-800 text-[10px] font-semibold text-zinc-300"
                    >
                      Activity Est.
                    </span>
                  )}
                </div>
                <p className="font-display text-2xl sm:text-3xl font-bold text-[#FC4C02] tabular-nums">
                  {formatRecordValue(rec)}
                </p>
              </div>
              <div className="pt-3 border-t border-zinc-800/80 text-xs text-zinc-400">
                <p className="font-medium text-zinc-200 truncate">{rec.activityName}</p>
                <p className="mt-0.5">{formatDateShort(rec.achievedAt)}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );

  return (
    <AppLayout>
      <div className="space-y-6 sm:space-y-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-zinc-800/80 pb-5 sm:pb-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#FC4C02]">
              VERIFIED MILESTONES
            </p>
            <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight mt-1">
              Personal Records
            </h1>
          </div>

          <select
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            aria-label="Select season year"
            className="min-h-[44px] w-full sm:w-auto rounded-xl border border-zinc-700 bg-[#141414] px-4 py-2 text-sm font-semibold text-white focus:border-[#FC4C02] focus:outline-none"
          >
            {[2026, 2025, 2024, 2023].map((y) => (
              <option key={y} value={y}>
                {y} Season
              </option>
            ))}
          </select>
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-[#141414] p-4 flex items-start gap-3 text-xs text-zinc-400">
          <Info className="w-4 h-4 text-[#FC4C02] shrink-0 mt-0.5" />
          <p>
            Records are derived strictly from your synced Strava activities. Distance splits (1 km,
            5 km, 10 km, Half Marathon, Marathon) are marked as <strong>Activity Est.</strong> and
            only appear when you have completed a run covering at least that full distance.
          </p>
        </div>

        {loading ? (
          <DashboardSkeleton />
        ) : (
          <div className="space-y-10">
            {renderSection('Running', Footprints, runRecords)}
            {renderSection('Cycling', Bike, rideRecords)}
            {renderSection('General Endurance', Trophy, generalRecords)}

            {data?.general && (data.general.mostActiveMonth || data.general.mostActiveWeekday) && (
              <section className="space-y-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-[#FC4C02]/15 text-[#FC4C02] flex items-center justify-center">
                    <Award className="w-4 h-4" />
                  </div>
                  <h2 className="font-display text-xl font-bold">Consistency Highlights</h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {data.general.mostActiveMonth && (
                    <div className="rounded-2xl border border-zinc-800/80 bg-[#141414] p-5">
                      <p className="text-xs uppercase tracking-wider text-zinc-400 font-semibold">
                        Most Active Month
                      </p>
                      <p className="font-display text-3xl font-bold mt-1 text-white">
                        {data.general.mostActiveMonth.label}
                      </p>
                      <p className="text-xs text-zinc-400 mt-1">
                        {data.general.mostActiveMonth.count} activities •{' '}
                        {data.general.mostActiveMonth.distanceKm} km
                      </p>
                    </div>
                  )}
                  {data.general.mostActiveWeekday && (
                    <div className="rounded-2xl border border-zinc-800/80 bg-[#141414] p-5">
                      <p className="text-xs uppercase tracking-wider text-zinc-400 font-semibold">
                        Most Active Weekday
                      </p>
                      <p className="font-display text-3xl font-bold mt-1 text-white">
                        {data.general.mostActiveWeekday.label}
                      </p>
                      <p className="text-xs text-zinc-400 mt-1">
                        {data.general.mostActiveWeekday.count} activities •{' '}
                        {data.general.mostActiveWeekday.distanceKm} km
                      </p>
                    </div>
                  )}
                </div>
              </section>
            )}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
