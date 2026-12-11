import { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, Search } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../services/api.js';
import { AppLayout } from '../layouts/AppLayout.jsx';
import { useToast } from '../components/Toast.jsx';
import { DashboardSkeleton } from '../components/Skeleton.jsx';
import {
  formatDateShort,
  formatDistanceKm,
  formatDuration,
  formatPaceMinPerKm,
  formatSpeedKmh,
} from '../utils/formatters.js';

export function AnalyticsPage() {
  const { showToast } = useToast();
  const [year, setYear] = useState(2026);
  const [overview, setOverview] = useState(null);
  const [activities, setActivities] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);

  // Filters & sorting
  const [search, setSearch] = useState('');
  const [type, setType] = useState('All');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [sortBy, setSortBy] = useState('startDateLocal');
  const [sortOrder, setSortOrder] = useState('desc');
  const [page, setPage] = useState(1);
  const [downloading, setDownloading] = useState(null);

  const buildActivityFilterParams = useCallback(
    (extra = {}) => {
      const params = new URLSearchParams({
        year: String(year),
        sortBy,
        sortOrder,
        ...extra,
      });
      if (search.trim()) params.set('search', search.trim());
      if (type !== 'All') params.set('type', type);
      if (fromDate) params.set('from', fromDate);
      if (toDate) params.set('to', toDate);
      return params;
    },
    [year, search, type, fromDate, toDate, sortBy, sortOrder]
  );

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    try {
      const params = buildActivityFilterParams({
        page: String(page),
        limit: '15',
      });

      const [ovRes, actRes] = await Promise.all([
        api.get(`/analytics/overview?year=${year}`),
        api.get(`/activities?${params.toString()}`),
      ]);

      setOverview(ovRes.data?.data || null);
      setActivities(actRes.data?.data || []);
      setMeta(actRes.data?.meta || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [year, page, buildActivityFilterParams, showToast]);

  const handleExport = async (format) => {
    if (downloading || meta.total === 0) return;
    setDownloading(format);
    try {
      const params = buildActivityFilterParams({ format });
      const res = await api.get(`/activities/export?${params.toString()}`, {
        responseType: 'blob',
      });

      const mimeType =
        format === 'json' ? 'application/json;charset=utf-8' : 'text/csv;charset=utf-8';
      const blob = new Blob([res.data], { type: mimeType });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `strava-activities-${year}.${format}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);

      showToast(`Exported ${meta.total} activities as ${format.toUpperCase()}`, 'success');
    } catch (err) {
      showToast(err.message || 'Failed to export activities', 'error');
    } finally {
      setDownloading(null);
    }
  };

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const handleFilterChange = (setter) => (value) => {
    setter(value);
    setPage(1);
  };

  return (
    <AppLayout>
      <div className="space-y-6 sm:space-y-10">
        {/* Editorial Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-zinc-800/80 pb-5 sm:pb-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#FC4C02]">
              ACTIVITY ANALYTICS
            </p>
            <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight mt-1">
              Performance & History
            </h1>
          </div>

          <select
            value={year}
            onChange={(e) => handleFilterChange(setYear)(Number(e.target.value))}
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

        {loading && !overview ? (
          <DashboardSkeleton />
        ) : (
          <>
            {/* Progression Charts */}
            {overview && overview.totalActivities > 0 && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Distance & Elevation Progression */}
                <div className="rounded-2xl border border-zinc-800/80 bg-[#141414] p-6">
                  <h2 className="font-display text-lg font-bold">Monthly Distance Progression</h2>
                  <p className="text-xs text-zinc-400 mb-5">Kilometers per month in {year}</p>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={overview.monthlyBreakdown}>
                        <defs>
                          <linearGradient id="distGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#FC4C02" stopOpacity={0.35} />
                            <stop offset="95%" stopColor="#FC4C02" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
                        <XAxis dataKey="label" stroke="#71717a" fontSize={12} tickLine={false} />
                        <YAxis stroke="#71717a" fontSize={12} tickLine={false} axisLine={false} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#141414',
                            borderColor: '#27272a',
                            borderRadius: '12px',
                          }}
                          formatter={(val) => [`${val} km`, 'Distance']}
                        />
                        <Area
                          type="monotone"
                          dataKey="distanceKm"
                          stroke="#FC4C02"
                          strokeWidth={2.5}
                          fill="url(#distGrad)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Weekday Rhythm / Elevation */}
                <div className="rounded-2xl border border-zinc-800/80 bg-[#141414] p-6">
                  <h2 className="font-display text-lg font-bold">Weekly Rhythm</h2>
                  <p className="text-xs text-zinc-400 mb-5">Activities by day of week</p>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={overview.weekdayDistribution}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
                        <XAxis dataKey="label" stroke="#71717a" fontSize={12} tickLine={false} />
                        <YAxis stroke="#71717a" fontSize={12} tickLine={false} axisLine={false} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#141414',
                            borderColor: '#27272a',
                            borderRadius: '12px',
                          }}
                          formatter={(val) => [val, 'Activities']}
                        />
                        <Bar dataKey="count" fill="#3B82F6" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Running Pace Progression */}
                {overview.paceProgression?.length > 1 && (
                  <div className="rounded-2xl border border-zinc-800/80 bg-[#141414] p-6">
                    <h2 className="font-display text-lg font-bold">Running Pace Progression</h2>
                    <p className="text-xs text-zinc-400 mb-5">
                      Moving pace in min/km (lower is faster)
                    </p>
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={overview.paceProgression}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
                          <XAxis dataKey="date" stroke="#71717a" fontSize={11} tickLine={false} />
                          <YAxis
                            stroke="#71717a"
                            fontSize={12}
                            tickLine={false}
                            axisLine={false}
                            domain={['auto', 'auto']}
                          />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: '#141414',
                              borderColor: '#27272a',
                              borderRadius: '12px',
                            }}
                            formatter={(val) => [`${val} min/km`, 'Pace']}
                          />
                          <Line
                            type="monotone"
                            dataKey="paceMinPerKm"
                            stroke="#10B981"
                            strokeWidth={2}
                            dot={{ r: 3, fill: '#10B981' }}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                )}

                {/* Monthly Elevation Progression */}
                <div className="rounded-2xl border border-zinc-800/80 bg-[#141414] p-6">
                  <h2 className="font-display text-lg font-bold">Elevation Progression</h2>
                  <p className="text-xs text-zinc-400 mb-5">Meters climbed per month</p>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={overview.monthlyBreakdown}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
                        <XAxis dataKey="label" stroke="#71717a" fontSize={12} tickLine={false} />
                        <YAxis stroke="#71717a" fontSize={12} tickLine={false} axisLine={false} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#141414',
                            borderColor: '#27272a',
                            borderRadius: '12px',
                          }}
                          formatter={(val) => [`${val} m`, 'Elevation']}
                        />
                        <Bar dataKey="elevationGain" fill="#F59E0B" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            )}

            {/* Activity History Table */}
            <div className="rounded-2xl border border-zinc-800/80 bg-[#141414] p-4 sm:p-6 space-y-5">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-xl font-bold">Activity History</h2>
                  <p className="text-xs text-zinc-400">{meta.total} activities matching filters</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:flex lg:flex-wrap items-center gap-2.5 sm:gap-3">
                  <div className="relative sm:col-span-2 lg:w-48">
                    <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => handleFilterChange(setSearch)(e.target.value)}
                      placeholder="Search activity..."
                      className="w-full min-h-[44px] rounded-xl border border-zinc-700 bg-[#1D1D1D] pl-9 pr-3 py-2 text-sm text-white placeholder-zinc-500 focus:border-[#FC4C02] focus:outline-none"
                    />
                  </div>

                  <select
                    value={type}
                    onChange={(e) => handleFilterChange(setType)(e.target.value)}
                    aria-label="Filter by sport type"
                    className="w-full lg:w-auto min-h-[44px] rounded-xl border border-zinc-700 bg-[#1D1D1D] px-3 py-2 text-sm text-white focus:border-[#FC4C02] focus:outline-none"
                  >
                    {['All', 'Run', 'Ride', 'Walk', 'Hike', 'Swim', 'Other'].map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>

                  <select
                    value={`${sortBy}:${sortOrder}`}
                    onChange={(e) => {
                      const [by, ord] = e.target.value.split(':');
                      setSortBy(by);
                      setSortOrder(ord);
                      setPage(1);
                    }}
                    aria-label="Sort activities"
                    className="w-full lg:w-auto min-h-[44px] rounded-xl border border-zinc-700 bg-[#1D1D1D] px-3 py-2 text-sm text-white focus:border-[#FC4C02] focus:outline-none"
                  >
                    <option value="startDateLocal:desc">Newest First</option>
                    <option value="startDateLocal:asc">Oldest First</option>
                    <option value="distance:desc">Longest Distance</option>
                    <option value="movingTime:desc">Longest Duration</option>
                    <option value="totalElevationGain:desc">Highest Elevation</option>
                  </select>

                  <input
                    type="date"
                    value={fromDate}
                    onChange={(e) => handleFilterChange(setFromDate)(e.target.value)}
                    aria-label="From date"
                    className="w-full lg:w-auto min-h-[44px] rounded-xl border border-zinc-700 bg-[#1D1D1D] px-3 py-2 text-sm text-white focus:border-[#FC4C02] focus:outline-none"
                  />
                  <input
                    type="date"
                    value={toDate}
                    onChange={(e) => handleFilterChange(setToDate)(e.target.value)}
                    aria-label="To date"
                    className="w-full lg:w-auto min-h-[44px] rounded-xl border border-zinc-700 bg-[#1D1D1D] px-3 py-2 text-sm text-white focus:border-[#FC4C02] focus:outline-none"
                  />

                  <div className="flex items-center gap-2 sm:col-span-2 lg:col-span-1">
                    <button
                      type="button"
                      onClick={() => handleExport('csv')}
                      disabled={Boolean(downloading) || meta.total === 0}
                      className="flex-1 lg:flex-initial min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-[#FC4C02]/60 bg-[#FC4C02]/15 px-3.5 py-2 text-sm font-medium text-[#FC4C02] hover:bg-[#FC4C02] hover:text-white disabled:opacity-40 disabled:pointer-events-none transition-colors"
                    >
                      <Download className="w-4 h-4 shrink-0" />
                      <span>{downloading === 'csv' ? 'Exporting...' : 'CSV'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleExport('json')}
                      disabled={Boolean(downloading) || meta.total === 0}
                      className="flex-1 lg:flex-initial min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-700 bg-[#1D1D1D] px-3.5 py-2 text-sm font-medium text-zinc-200 hover:border-zinc-500 hover:bg-zinc-800 disabled:opacity-40 disabled:pointer-events-none transition-colors"
                    >
                      <Download className="w-4 h-4 shrink-0" />
                      <span>{downloading === 'json' ? 'Exporting...' : 'JSON'}</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Mobile Card List */}
              <div className="md:hidden space-y-3">
                {activities.length === 0 ? (
                  <p className="py-8 text-center text-sm text-zinc-400">
                    No activities match your current filters.
                  </p>
                ) : (
                  activities.map((act) => {
                    const isRun = (act.sportType || '').toLowerCase().includes('run');
                    return (
                      <div
                        key={act.id}
                        className="rounded-xl border border-zinc-800/80 bg-[#1D1D1D]/60 p-3.5 space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-medium text-sm text-white truncate">{act.name}</p>
                            <p className="text-xs text-zinc-400 mt-0.5">
                              {formatDateShort(act.startDateLocal)}
                            </p>
                          </div>
                          <span className="px-2.5 py-0.5 rounded-full bg-[#141414] border border-zinc-800 text-[11px] text-zinc-300 shrink-0">
                            {act.sportType}
                          </span>
                        </div>
                        <div className="grid grid-cols-3 gap-2 pt-2 border-t border-zinc-800/80 text-xs">
                          <div>
                            <p className="text-[10px] uppercase text-zinc-500">Distance</p>
                            <p className="font-semibold text-white tabular-nums">
                              {formatDistanceKm(act.distance)} km
                            </p>
                          </div>
                          <div>
                            <p className="text-[10px] uppercase text-zinc-500">Time</p>
                            <p className="text-zinc-200 tabular-nums">
                              {formatDuration(act.movingTime)}
                            </p>
                          </div>
                          <div>
                            <p className="text-[10px] uppercase text-zinc-500">
                              {isRun ? 'Pace' : 'Speed'}
                            </p>
                            <p className="text-zinc-200 tabular-nums">
                              {isRun
                                ? formatPaceMinPerKm(act.movingTime, act.distance)
                                : formatSpeedKmh(act.averageSpeed)}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-zinc-800 text-xs uppercase tracking-wider text-zinc-400">
                      <th className="py-3 pr-4 font-semibold">Activity</th>
                      <th className="py-3 px-4 font-semibold">Type</th>
                      <th className="py-3 px-4 font-semibold">Date</th>
                      <th className="py-3 px-4 font-semibold text-right">Distance</th>
                      <th className="py-3 px-4 font-semibold text-right">Moving Time</th>
                      <th className="py-3 px-4 font-semibold text-right">Pace / Speed</th>
                      <th className="py-3 pl-4 font-semibold text-right">Elevation</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800/60 text-sm">
                    {activities.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-10 text-center text-zinc-400">
                          No activities match your current filters.
                        </td>
                      </tr>
                    ) : (
                      activities.map((act) => {
                        const isRun = (act.sportType || '').toLowerCase().includes('run');
                        return (
                          <tr key={act.id} className="hover:bg-[#1D1D1D]/60 transition-colors">
                            <td className="py-3.5 pr-4 font-medium text-white max-w-[240px] truncate">
                              {act.name}
                            </td>
                            <td className="py-3.5 px-4">
                              <span className="px-2.5 py-1 rounded-full bg-[#1D1D1D] text-xs text-zinc-300">
                                {act.sportType}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 text-zinc-400 whitespace-nowrap">
                              {formatDateShort(act.startDateLocal)}
                            </td>
                            <td className="py-3.5 px-4 text-right font-semibold tabular-nums">
                              {formatDistanceKm(act.distance)} km
                            </td>
                            <td className="py-3.5 px-4 text-right text-zinc-300 tabular-nums">
                              {formatDuration(act.movingTime)}
                            </td>
                            <td className="py-3.5 px-4 text-right text-zinc-300 tabular-nums">
                              {isRun
                                ? formatPaceMinPerKm(act.movingTime, act.distance)
                                : formatSpeedKmh(act.averageSpeed)}
                            </td>
                            <td className="py-3.5 pl-4 text-right text-zinc-300 tabular-nums">
                              {Math.round(Number(act.totalElevationGain || 0))} m
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {meta.totalPages > 1 && (
                <div className="flex items-center justify-between pt-4 border-t border-zinc-800">
                  <p className="text-xs text-zinc-400">
                    Page {meta.page} of {meta.totalPages}
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-label="Previous page"
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      disabled={page <= 1}
                      className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg border border-zinc-700 bg-[#1D1D1D] disabled:opacity-40 hover:bg-zinc-800"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      aria-label="Next page"
                      onClick={() => setPage((p) => Math.min(meta.totalPages, p + 1))}
                      disabled={page >= meta.totalPages}
                      className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg border border-zinc-700 bg-[#1D1D1D] disabled:opacity-40 hover:bg-zinc-800"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </AppLayout>
  );
}
