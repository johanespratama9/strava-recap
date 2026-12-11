import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Activity,
  Calendar,
  Clock,
  Flame,
  Mountain,
  RefreshCw,
  Route,
  Sparkles,
  Trophy,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../services/api.js';
import { useAuth } from '../hooks/useAuth.jsx';
import { useToast } from '../components/Toast.jsx';
import { AppLayout } from '../layouts/AppLayout.jsx';
import { DashboardSkeleton } from '../components/Skeleton.jsx';
import { CountUpNumber } from '../components/CountUpNumber.jsx';
import { AthleteAvatar } from '../components/AthleteAvatar.jsx';
import { formatDateShort, formatDuration, formatRecordValue } from '../utils/formatters.js';

const SPORT_COLORS = ['#FC4C02', '#3B82F6', '#10B981', '#A855F7', '#F59E0B', '#EC4899'];

export function DashboardPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [year, setYear] = useState(2026);
  const [overview, setOverview] = useState(null);
  const [records, setRecords] = useState([]);
  const [syncStatus, setSyncStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);

  const loadDashboard = useCallback(async (selectedYear) => {
    setLoading(true);
    try {
      const [ovRes, prRes, syncRes] = await Promise.all([
        api.get(`/analytics/overview?year=${selectedYear}`),
        api.get(`/analytics/personal-records?year=${selectedYear}`),
        api.get('/sync/status'),
      ]);
      setOverview(ovRes.data?.data || null);
      setRecords(prRes.data?.data?.records || []);
      setSyncStatus(syncRes.data?.data || null);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadDashboard(year);
  }, [year, loadDashboard]);

  useEffect(() => {
    if (searchParams.get('connected') === '1') {
      showToast('Strava connected! Click Sync Activities to import your workouts.', 'success');
      searchParams.delete('connected');
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams, showToast]);

  const handleSync = async () => {
    setSyncing(true);
    setSyncStatus((prev) => ({ ...(prev || {}), status: 'SYNCHRONIZING' }));
    try {
      const res = await api.post('/activities/sync', { year });
      const fetched = res.data?.data?.activitiesFetched ?? 0;
      showToast(`Synchronized ${fetched} activities from Strava`, 'success');
      await loadDashboard(year);
    } catch (err) {
      showToast(err.message, 'error');
      setSyncStatus((prev) => ({ ...(prev || {}), status: 'FAILED', errorMessage: err.message }));
    } finally {
      setSyncing(false);
    }
  };

  const statusBadge = () => {
    const st = syncing ? 'SYNCHRONIZING' : syncStatus?.status || 'NOT_SYNCHRONIZED';
    if (st === 'SYNCHRONIZING') {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/15 text-blue-400 text-xs font-semibold">
          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
          Synchronizing
        </span>
      );
    }
    if (st === 'SUCCESS') {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-400 text-xs font-semibold">
          <span className="w-2 h-2 rounded-full bg-emerald-400" />
          Successfully synchronized
        </span>
      );
    }
    if (st === 'FAILED') {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-500/15 text-red-400 text-xs font-semibold">
          <span className="w-2 h-2 rounded-full bg-red-400" />
          Synchronization failed
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-zinc-800 text-zinc-400 text-xs font-semibold">
        <span className="w-2 h-2 rounded-full bg-zinc-500" />
        Not synchronized
      </span>
    );
  };

  return (
    <AppLayout>
      <div className="space-y-8">
        {/* Athlete Header & Controls */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 sm:gap-6 rounded-2xl border border-zinc-800/80 bg-[#141414] p-4 sm:p-6">
          <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
            <AthleteAvatar
              src={user?.profilePicture}
              name={user?.name}
              className="w-12 h-12 sm:w-16 sm:h-16 border-2 border-[#FC4C02] shrink-0"
              fallbackClassName="bg-[#1D1D1D] text-[#FC4C02] text-base sm:text-xl"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-xl sm:text-3xl font-bold tracking-tight truncate">
                  {user?.name}
                </h1>
                {statusBadge()}
              </div>
              <p className="text-xs sm:text-sm text-zinc-400 mt-1">
                {syncStatus?.completedAt
                  ? `Last synced ${formatDateShort(syncStatus.completedAt)} • ${syncStatus.activitiesFetched} fetched`
                  : 'Connect & sync your Strava activities to build your recap'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 sm:gap-3 w-full lg:w-auto">
            <select
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              aria-label="Select year"
              className="min-h-[44px] rounded-xl border border-zinc-700 bg-[#1D1D1D] px-3 sm:px-3.5 py-2 text-sm font-semibold text-white focus:border-[#FC4C02] focus:outline-none"
            >
              {[2026, 2025, 2024, 2023].map((y) => (
                <option key={y} value={y}>
                  {y} Season
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleSync}
              disabled={syncing}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 px-3.5 sm:px-4 py-2 rounded-xl border border-zinc-700 bg-[#1D1D1D] hover:bg-zinc-800 disabled:opacity-50 text-sm font-semibold transition-colors"
            >
              <RefreshCw className={`w-4 h-4 shrink-0 ${syncing ? 'animate-spin' : ''}`} />
              <span className="truncate">{syncing ? 'Syncing...' : 'Sync Activities'}</span>
            </button>

            <Link
              to={`/wrapped/${year}`}
              className="col-span-2 sm:col-span-1 min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#FC4C02] hover:bg-[#e54502] text-white text-sm font-semibold shadow-lg shadow-[#FC4C02]/20 transition-all"
            >
              <Sparkles className="w-4 h-4 shrink-0" />
              Generate Recap
            </Link>
          </div>
        </div>

        {loading ? (
          <DashboardSkeleton />
        ) : !overview || overview.totalActivities === 0 ? (
          <div className="rounded-2xl border border-zinc-800 bg-[#141414] p-12 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-[#FC4C02]/15 text-[#FC4C02] flex items-center justify-center mx-auto">
              <Activity className="w-7 h-7" />
            </div>
            <h2 className="font-display text-2xl font-bold">No activities found for {year}</h2>
            <p className="text-sm text-zinc-400 max-w-md mx-auto">
              Click <strong>Sync Activities</strong> above to import your workouts from Strava, or
              switch the year selector to view another season.
            </p>
            <button
              onClick={handleSync}
              disabled={syncing}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#FC4C02] hover:bg-[#e54502] text-sm font-semibold transition-colors"
            >
              <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
              Sync Strava Activities
            </button>
          </div>
        ) : (
          <>
            {/* KPI Grid */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
              <div className="rounded-2xl border border-zinc-800/80 bg-[#141414] p-4 sm:p-5">
                <div className="flex items-center justify-between text-zinc-400 text-[11px] sm:text-xs font-medium uppercase tracking-wider">
                  <span>Activities</span>
                  <Activity className="w-4 h-4 text-[#FC4C02] shrink-0" />
                </div>
                <p className="font-display text-2xl sm:text-3xl font-bold mt-2">
                  <CountUpNumber value={overview.totalActivities} />
                </p>
                <p className="text-xs text-zinc-500 mt-1">{overview.activeDays} active days</p>
              </div>

              <div className="rounded-2xl border border-zinc-800/80 bg-[#141414] p-4 sm:p-5">
                <div className="flex items-center justify-between text-zinc-400 text-[11px] sm:text-xs font-medium uppercase tracking-wider">
                  <span>Distance</span>
                  <Route className="w-4 h-4 text-blue-400 shrink-0" />
                </div>
                <p className="font-display text-2xl sm:text-3xl font-bold mt-2">
                  <CountUpNumber value={overview.totalDistanceKm} decimals={1} suffix=" km" />
                </p>
                <p className="text-xs text-zinc-500 mt-1">
                  Avg {overview.averageDistanceKm} km / session
                </p>
              </div>

              <div className="rounded-2xl border border-zinc-800/80 bg-[#141414] p-4 sm:p-5">
                <div className="flex items-center justify-between text-zinc-400 text-[11px] sm:text-xs font-medium uppercase tracking-wider">
                  <span>Moving Time</span>
                  <Clock className="w-4 h-4 text-emerald-400 shrink-0" />
                </div>
                <p className="font-display text-2xl sm:text-3xl font-bold mt-2 tabular-nums">
                  {formatDuration(overview.totalMovingTimeSeconds)}
                </p>
                <p className="text-xs text-zinc-500 mt-1">Pure active time</p>
              </div>

              <div className="rounded-2xl border border-zinc-800/80 bg-[#141414] p-4 sm:p-5">
                <div className="flex items-center justify-between text-zinc-400 text-[11px] sm:text-xs font-medium uppercase tracking-wider">
                  <span>Elevation</span>
                  <Mountain className="w-4 h-4 text-amber-400 shrink-0" />
                </div>
                <p className="font-display text-2xl sm:text-3xl font-bold mt-2">
                  <CountUpNumber value={overview.totalElevationGain} suffix=" m" />
                </p>
                <p className="text-xs text-zinc-500 mt-1">Total vertical climbed</p>
              </div>

              <div className="col-span-2 md:col-span-1 rounded-2xl border border-zinc-800/80 bg-[#141414] p-4 sm:p-5">
                <div className="flex items-center justify-between text-zinc-400 text-[11px] sm:text-xs font-medium uppercase tracking-wider">
                  <span>Calories</span>
                  <Flame className="w-4 h-4 text-pink-400 shrink-0" />
                </div>
                <p className="font-display text-2xl sm:text-3xl font-bold mt-2 tabular-nums">
                  {overview.hasCaloriesData
                    ? `${overview.totalCalories.toLocaleString()}`
                    : 'N/A'}
                </p>
                <p className="text-xs text-zinc-500 mt-1">
                  {overview.hasCaloriesData ? 'kcal recorded' : 'Not recorded by device'}
                </p>
              </div>
            </div>

            {/* Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 sm:gap-6">
              {/* Monthly Distance Chart */}
              <div className="lg:col-span-2 rounded-2xl border border-zinc-800/80 bg-[#141414] p-4 sm:p-6">
                <div className="flex items-center justify-between gap-3 mb-5 sm:mb-6">
                  <div>
                    <h2 className="font-display text-base sm:text-lg font-bold">Monthly Distance ({year})</h2>
                    <p className="text-xs text-zinc-400">Kilometers logged per month</p>
                  </div>
                  <Link
                    to="/analytics"
                    className="text-xs font-semibold text-[#FC4C02] hover:underline shrink-0"
                  >
                    Deep Analytics →
                  </Link>
                </div>
                <div className="h-56 sm:h-72">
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
                          color: '#fff',
                        }}
                        formatter={(val) => [`${val} km`, 'Distance']}
                      />
                      <Bar dataKey="distanceKm" fill="#FC4C02" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Activity Type Breakdown */}
              <div className="rounded-2xl border border-zinc-800/80 bg-[#141414] p-6 flex flex-col">
                <h2 className="font-display text-lg font-bold">Activity Breakdown</h2>
                <p className="text-xs text-zinc-400 mb-4">Distribution by sport type</p>

                <div className="h-48">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={overview.activityDistribution}
                        dataKey="count"
                        nameKey="type"
                        cx="50%"
                        cy="50%"
                        innerRadius={45}
                        outerRadius={75}
                        paddingAngle={3}
                      >
                        {overview.activityDistribution.map((entry, idx) => (
                          <Cell
                            key={entry.type}
                            fill={SPORT_COLORS[idx % SPORT_COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#141414',
                          borderColor: '#27272a',
                          borderRadius: '12px',
                          color: '#fff',
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="space-y-2.5 mt-4 flex-1">
                  {overview.activityDistribution.map((item, idx) => (
                    <div key={item.type} className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: SPORT_COLORS[idx % SPORT_COLORS.length] }}
                        />
                        <span className="font-medium">{item.type}</span>
                      </div>
                      <span className="text-zinc-400 tabular-nums">
                        {item.count} ({item.distanceKm} km)
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Bottom Row: Latest Activity & Personal Records Preview */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {overview.latestActivity && (
                <div className="rounded-2xl border border-zinc-800/80 bg-[#141414] p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-lg font-bold">Latest Activity</h2>
                    <span className="px-2.5 py-1 rounded-full bg-[#1D1D1D] text-xs font-medium text-zinc-300">
                      {overview.latestActivity.sportType}
                    </span>
                  </div>
                  <div>
                    <p className="text-xl font-bold">{overview.latestActivity.name}</p>
                    <p className="text-xs text-zinc-400 flex items-center gap-1.5 mt-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {formatDateShort(overview.latestActivity.startDateLocal)}
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-4 pt-3 border-t border-zinc-800">
                    <div>
                      <p className="text-xs text-zinc-400">Distance</p>
                      <p className="font-display text-xl font-bold tabular-nums">
                        {overview.latestActivity.distanceKm} km
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-zinc-400">Moving Time</p>
                      <p className="font-display text-xl font-bold tabular-nums">
                        {formatDuration(overview.latestActivity.movingTimeSeconds)}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <div className="rounded-2xl border border-zinc-800/80 bg-[#141414] p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Trophy className="w-5 h-5 text-amber-400" />
                    <h2 className="font-display text-lg font-bold">Top Personal Records</h2>
                  </div>
                  <Link to="/records" className="text-xs font-semibold text-[#FC4C02] hover:underline">
                    View All →
                  </Link>
                </div>

                {records.length === 0 ? (
                  <p className="text-sm text-zinc-400">
                    No verifiable personal records for {year} yet.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {records.slice(0, 4).map((rec) => (
                      <div
                        key={rec.category}
                        className="flex items-center justify-between gap-3 rounded-xl bg-[#1D1D1D] px-4 py-3"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold">{rec.label}</p>
                          <p className="text-xs text-zinc-400 truncate">{rec.activityName}</p>
                        </div>
                        <span className="font-display font-bold text-[#FC4C02] tabular-nums shrink-0">
                          {formatRecordValue(rec)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </AppLayout>
  );
}
