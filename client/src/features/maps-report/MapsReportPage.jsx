import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, CalendarRange, Download, Layers, Map as MapIcon } from 'lucide-react';
import { api } from '../../services/api.js';
import { AppLayout } from '../../layouts/AppLayout.jsx';
import { useToast } from '../../components/Toast.jsx';
import { EXPORT_FORMATS, renderNodeToPngBlob, triggerDownload } from '../wrapped/exportWrapped.js';
import { YearSelector } from '../photo-wrapped/components/YearSelector.jsx';
import { filterRoutesByActivity } from '../photo-wrapped/components/RouteDecoration.jsx';
import { MapsReportCanvas } from './components/MapsReportCanvas.jsx';

const MONTH_OPTIONS = [
  { idx: 0, short: 'Jan', full: 'January' },
  { idx: 1, short: 'Feb', full: 'February' },
  { idx: 2, short: 'Mar', full: 'March' },
  { idx: 3, short: 'Apr', full: 'April' },
  { idx: 4, short: 'May', full: 'May' },
  { idx: 5, short: 'Jun', full: 'June' },
  { idx: 6, short: 'Jul', full: 'July' },
  { idx: 7, short: 'Aug', full: 'August' },
  { idx: 8, short: 'Sep', full: 'September' },
  { idx: 9, short: 'Oct', full: 'October' },
  { idx: 10, short: 'Nov', full: 'November' },
  { idx: 11, short: 'Dec', full: 'December' },
];

const ACTIVITY_FILTERS = [
  { id: 'all', label: 'All GPS' },
  { id: 'run', label: 'Running' },
  { id: 'trail', label: 'Trail' },
  { id: 'ride', label: 'Cycling' },
  { id: 'walk_hike', label: 'Walk & Hike' },
];

const ROUTE_COLORS = [
  { value: '#FC4C02', label: 'Strava Orange' },
  { value: '#FFFFFF', label: 'Pure White' },
  { value: '#F59E0B', label: 'Amber Gold' },
  { value: '#38BDF8', label: 'Electric Sky' },
];

const CYCLING_SPORTS = new Set([
  'Ride',
  'VirtualRide',
  'GravelRide',
  'MountainBikeRide',
  'EBikeRide',
  'Velomobile',
]);

function computePeriodSummary(routes, activityFilter) {
  let totalDistanceKm = 0;
  let totalMovingTimeSeconds = 0;
  let totalElevationGain = 0;
  let allRides = routes.length > 0;

  for (const r of routes) {
    totalDistanceKm += Number(r.distanceKm || 0);
    totalMovingTimeSeconds += Number(r.movingTimeSeconds || 0);
    totalElevationGain += Number(r.elevationGain || 0);
    if (!CYCLING_SPORTS.has(r.sportType)) {
      allRides = false;
    }
  }

  const isRideOnly = activityFilter === 'ride' || allRides;
  let avgPaceLabel = null;
  if (totalDistanceKm > 0 && totalMovingTimeSeconds > 0) {
    if (isRideOnly) {
      const speedKmh = totalDistanceKm / (totalMovingTimeSeconds / 3600);
      avgPaceLabel = `${speedKmh.toFixed(1)} km/h`;
    } else {
      const secPerKm = totalMovingTimeSeconds / totalDistanceKm;
      const mins = Math.floor(secPerKm / 60);
      const secs = Math.round(secPerKm % 60);
      avgPaceLabel =
        secs === 60
          ? `${mins + 1}:00 /km`
          : `${mins}:${String(secs).padStart(2, '0')} /km`;
    }
  }

  return {
    totalActivities: routes.length,
    totalDistanceKm,
    totalMovingTimeSeconds,
    totalElevationGain,
    avgPaceLabel,
    isRideOnly,
  };
}

export function MapsReportPage() {
  const { showToast } = useToast();

  const [years, setYears] = useState([]);
  const [selectedYear, setSelectedYear] = useState(null);
  const [yearData, setYearData] = useState(null);
  const [loadingYears, setLoadingYears] = useState(true);
  const [loadingStats, setLoadingStats] = useState(false);

  const [reportScope, setReportScope] = useState('monthly'); // 'monthly' | 'yearly'
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
  const [activityFilter, setActivityFilter] = useState('all');
  const [mapStyle, setMapStyle] = useState('grid'); // 'grid' | 'overlay' | 'months'
  const [routeColor, setRouteColor] = useState('#FC4C02');
  const [showBranding, setShowBranding] = useState(true);
  const [exportFormat, setExportFormat] = useState('story');
  const [exporting, setExporting] = useState(false);

  const previewContainerRef = useRef(null);
  const exportNodeRef = useRef(null);
  const [previewScale, setPreviewScale] = useState(0.65);

  const formatSpec = EXPORT_FORMATS[exportFormat] || EXPORT_FORMATS.story;

  useEffect(() => {
    const updateScale = () => {
      const containerW = previewContainerRef.current?.clientWidth
        ? previewContainerRef.current.clientWidth - 24
        : window.innerWidth - 64;
      const maxH = window.innerWidth >= 1024 ? window.innerHeight - 230 : 480;
      const s = Math.min(containerW / formatSpec.canvasWidth, maxH / formatSpec.canvasHeight, 1);
      setPreviewScale(Math.max(0.28, s));
    };
    updateScale();
    window.addEventListener('resize', updateScale);
    return () => window.removeEventListener('resize', updateScale);
  }, [formatSpec.canvasWidth, formatSpec.canvasHeight]);

  useEffect(() => {
    let active = true;
    setLoadingYears(true);
    api
      .get('/photo-wrapped/years')
      .then((res) => {
        if (!active) return;
        const avail = res.data?.data?.years || [];
        setYears(avail);
        if (avail.length > 0) {
          setSelectedYear(avail[0]);
        }
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => {
        if (active) setLoadingYears(false);
      });
    return () => {
      active = false;
    };
  }, [showToast]);

  const fetchYearStats = useCallback(
    async (y) => {
      if (!y) return;
      setLoadingStats(true);
      try {
        const res = await api.get(`/photo-wrapped/${y}/statistics`);
        const data = res.data?.data || null;
        setYearData(data);

        // Default to the latest month that has GPS routes
        const routes = data?.routes || [];
        if (routes.length > 0) {
          const monthsWithRoutes = routes
            .map((r) => (r.startDateLocal ? new Date(r.startDateLocal).getUTCMonth() : -1))
            .filter((m) => m >= 0);
          if (monthsWithRoutes.length > 0) {
            setSelectedMonth(Math.max(...monthsWithRoutes));
          }
        }
      } catch (err) {
        showToast(err.message, 'error');
      } finally {
        setLoadingStats(false);
      }
    },
    [showToast]
  );

  useEffect(() => {
    if (selectedYear) {
      fetchYearStats(selectedYear);
    }
  }, [selectedYear, fetchYearStats]);

  const monthCounts = useMemo(() => {
    const counts = Array(12).fill(0);
    const allRoutes = filterRoutesByActivity(yearData?.routes || [], activityFilter);
    for (const r of allRoutes) {
      if (!r.startDateLocal) continue;
      const m = new Date(r.startDateLocal).getUTCMonth();
      if (m >= 0 && m < 12) counts[m] += 1;
    }
    return counts;
  }, [yearData, activityFilter]);

  const scopedRoutes = useMemo(() => {
    const filtered = filterRoutesByActivity(yearData?.routes || [], activityFilter);
    if (reportScope === 'yearly') return filtered;
    return filtered.filter((r) => {
      if (!r.startDateLocal) return false;
      return new Date(r.startDateLocal).getUTCMonth() === selectedMonth;
    });
  }, [yearData, activityFilter, reportScope, selectedMonth]);

  const summary = useMemo(
    () => computePeriodSummary(scopedRoutes, activityFilter),
    [scopedRoutes, activityFilter]
  );

  const monthlyRecap = useMemo(() => {
    if (reportScope !== 'yearly') return null;
    const buckets = MONTH_OPTIONS.map((m) => ({
      monthIdx: m.idx,
      short: m.short.toUpperCase(),
      full: m.full,
      routes: [],
    }));
    for (const r of scopedRoutes) {
      if (!r.startDateLocal) continue;
      const m = new Date(r.startDateLocal).getUTCMonth();
      if (m >= 0 && m < 12) {
        buckets[m].routes.push(r);
      }
    }
    return buckets.map((b) => ({
      ...b,
      summary: computePeriodSummary(b.routes, activityFilter),
    }));
  }, [reportScope, scopedRoutes, activityFilter]);

  const yearlyExtras = useMemo(() => {
    if (reportScope !== 'yearly' || !monthlyRecap) return null;
    const activeMonthsCount = monthlyRecap.filter((m) => m.routes.length > 0).length;
    let longestRoute = null;
    for (const r of scopedRoutes) {
      if (!longestRoute || Number(r.distanceKm || 0) > Number(longestRoute.distanceKm || 0)) {
        longestRoute = r;
      }
    }
    const totalSec = summary.totalMovingTimeSeconds || 0;
    const hours = Math.floor(totalSec / 3600);
    const mins = Math.round((totalSec % 3600) / 60);
    const movingTimeLabel = hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
    return {
      activeMonthsCount,
      movingTimeLabel,
      longestRoute: longestRoute
        ? { name: longestRoute.name, distanceKm: longestRoute.distanceKm }
        : null,
    };
  }, [reportScope, monthlyRecap, scopedRoutes, summary.totalMovingTimeSeconds]);

  const monthMeta = MONTH_OPTIONS[selectedMonth] || MONTH_OPTIONS[0];
  const reportTitle = reportScope === 'yearly' ? 'FULL YEAR MAPS RECAP' : 'MONTHLY MAPS REPORT';
  const periodLabel =
    reportScope === 'yearly'
      ? `${selectedYear || ''} FULL YEAR`
      : `${monthMeta.full.toUpperCase()} ${selectedYear || ''}`;

  const handleDownloadPng = async () => {
    if (!exportNodeRef.current) return;
    setExporting(true);
    try {
      const blob = await renderNodeToPngBlob(exportNodeRef.current, exportFormat);
      const suffix =
        reportScope === 'yearly'
          ? `${selectedYear}-full-year-recap`
          : `${selectedYear}-${monthMeta.short.toLowerCase()}`;
      triggerDownload(blob, `strava-maps-recap-${suffix}-${exportFormat}.png`);
      showToast('Maps Recap PNG downloaded!', 'success');
    } catch (err) {
      showToast('Export failed: ' + err.message, 'error');
    } finally {
      setExporting(false);
    }
  };

  const scaledW = Math.round(formatSpec.canvasWidth * previewScale);
  const scaledH = Math.round(formatSpec.canvasHeight * previewScale);

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="border-b border-zinc-800/80 pb-5">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#FC4C02]">
            GPS TELEMETRY
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight mt-1">
            Maps Report
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            Monthly & yearly route reports with pace, distance, and elevation.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Controls */}
          <div className="lg:col-span-5 space-y-5 rounded-2xl border border-zinc-800/80 bg-[#141414] p-4 sm:p-6">
            {loadingYears ? (
              <div className="h-14 rounded-xl bg-[#1D1D1D] animate-pulse" />
            ) : (
              <YearSelector
                years={years}
                selectedYear={selectedYear}
                onChange={setSelectedYear}
                disabled={loadingStats}
              />
            )}

            {/* Report Scope: Monthly vs Yearly */}
            <div className="space-y-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Report Period
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setReportScope('monthly');
                    if (mapStyle === 'months') setMapStyle('grid');
                  }}
                  className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border text-xs font-semibold transition-colors ${
                    reportScope === 'monthly'
                      ? 'border-[#FC4C02] bg-[#FC4C02] text-white'
                      : 'border-zinc-800 bg-[#1D1D1D] text-zinc-300 hover:border-zinc-700'
                  }`}
                >
                  <Calendar className="w-4 h-4" />
                  Per Bulan (Monthly)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setReportScope('yearly');
                    setMapStyle('grid');
                  }}
                  className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border text-xs font-semibold transition-colors ${
                    reportScope === 'yearly'
                      ? 'border-[#FC4C02] bg-[#FC4C02] text-white'
                      : 'border-zinc-800 bg-[#1D1D1D] text-zinc-300 hover:border-zinc-700'
                  }`}
                >
                  <CalendarRange className="w-4 h-4" />
                  Setahun Full (Recap)
                </button>
              </div>
            </div>

            {/* Month Picker (Monthly only) */}
            {reportScope === 'monthly' && (
              <div className="space-y-2">
                <label
                  htmlFor="maps-month-select"
                  className="block text-xs font-semibold uppercase tracking-wider text-zinc-400"
                >
                  Select Month
                </label>
                <select
                  id="maps-month-select"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(Number(e.target.value))}
                  disabled={loadingStats}
                  className="w-full min-h-[44px] rounded-xl border border-zinc-700 bg-[#1D1D1D] px-3.5 py-2.5 text-sm font-semibold text-white focus:border-[#FC4C02] focus:outline-none"
                >
                  {MONTH_OPTIONS.map((m) => {
                    const count = monthCounts[m.idx];
                    return (
                      <option key={m.idx} value={m.idx}>
                        {m.full} ({count} {count === 1 ? 'route' : 'routes'})
                      </option>
                    );
                  })}
                </select>
              </div>
            )}

            {/* Map Style */}
            <div className="space-y-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Map Display
              </label>
              <div className={`grid gap-2 ${reportScope === 'yearly' ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-2'}`}>
                {reportScope === 'yearly' && (
                  <button
                    type="button"
                    onClick={() => setMapStyle('months')}
                    className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl border text-xs font-semibold transition-colors ${
                      mapStyle === 'months'
                        ? 'border-[#FC4C02] bg-[#FC4C02]/15 text-white'
                        : 'border-zinc-800 bg-[#1D1D1D] text-zinc-400 hover:text-white'
                    }`}
                  >
                    <CalendarRange className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">12 Months</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setMapStyle('grid')}
                  className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl border text-xs font-semibold transition-colors ${
                    mapStyle === 'grid'
                      ? 'border-[#FC4C02] bg-[#FC4C02]/15 text-white'
                      : 'border-zinc-800 bg-[#1D1D1D] text-zinc-400 hover:text-white'
                  }`}
                >
                  <MapIcon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">
                    {reportScope === 'yearly' ? `All Routes (${scopedRoutes.length})` : 'Mini Maps Grid'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setMapStyle('overlay')}
                  className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl border text-xs font-semibold transition-colors ${
                    mapStyle === 'overlay'
                      ? 'border-[#FC4C02] bg-[#FC4C02]/15 text-white'
                      : 'border-zinc-800 bg-[#1D1D1D] text-zinc-400 hover:text-white'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">Overlay</span>
                </button>
              </div>
            </div>

            {/* Activity Filter */}
            <div className="space-y-1.5">
              <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Activity Filter
              </span>
              <div className="flex flex-wrap gap-1.5">
                {ACTIVITY_FILTERS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setActivityFilter(f.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                      activityFilter === f.id
                        ? 'bg-[#FC4C02] text-white'
                        : 'bg-[#1D1D1D] text-zinc-400 hover:text-white'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Color & Branding */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-zinc-800">
              <div className="flex items-center gap-2.5">
                <span className="text-xs text-zinc-400 font-medium">Route Color:</span>
                {ROUTE_COLORS.map((c) => (
                  <button
                    key={c.value}
                    type="button"
                    title={c.label}
                    aria-label={`Select ${c.label}`}
                    onClick={() => setRouteColor(c.value)}
                    className={`w-8 h-8 sm:w-6 sm:h-6 rounded-full border-2 transition-transform ${
                      routeColor === c.value ? 'border-white scale-110' : 'border-zinc-700'
                    }`}
                    style={{ backgroundColor: c.value }}
                  />
                ))}
              </div>

              <label className="inline-flex items-center gap-2 text-xs text-zinc-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={showBranding}
                  onChange={(e) => setShowBranding(e.target.checked)}
                  className="rounded border-zinc-700 bg-[#141414] text-[#FC4C02] focus:ring-[#FC4C02]"
                />
                <span>Branding</span>
              </label>
            </div>
          </div>

          {/* Right Column: Live Preview & Export */}
          <div className="lg:col-span-7 lg:sticky lg:top-24 space-y-4">
            <div className="rounded-2xl border border-zinc-800/80 bg-[#141414] p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-base font-bold">Report Preview</h2>
                  <p className="text-xs text-zinc-400">
                    {formatSpec.width}×{formatSpec.height} px • {scopedRoutes.length} GPS routes
                  </p>
                </div>

                <div className="flex items-center gap-1 rounded-full bg-[#090909] border border-zinc-800 p-1">
                  {Object.entries(EXPORT_FORMATS).map(([key, fmt]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setExportFormat(key)}
                      className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                        exportFormat === key
                          ? 'bg-[#FC4C02] text-white'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      {fmt.shortLabel}
                    </button>
                  ))}
                </div>
              </div>

              <div
                ref={previewContainerRef}
                className="w-full flex items-center justify-center bg-[#090909] rounded-xl p-3 border border-zinc-800/70 min-h-[260px] sm:min-h-[340px]"
              >
                {yearData ? (
                  <div
                    style={{ width: `${scaledW}px`, height: `${scaledH}px` }}
                    className="relative rounded-xl overflow-hidden shadow-2xl border border-zinc-800"
                  >
                    <div
                      style={{
                        width: `${formatSpec.canvasWidth}px`,
                        height: `${formatSpec.canvasHeight}px`,
                        transform: `scale(${previewScale})`,
                        transformOrigin: 'top left',
                      }}
                    >
                      <MapsReportCanvas
                        title={reportTitle}
                        periodLabel={periodLabel}
                        routes={scopedRoutes}
                        summary={summary}
                        monthlyRecap={monthlyRecap}
                        yearlyExtras={yearlyExtras}
                        mapStyle={mapStyle}
                        routeColor={routeColor}
                        showBranding={showBranding}
                        canvasWidth={formatSpec.canvasWidth}
                        canvasHeight={formatSpec.canvasHeight}
                      />
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-zinc-500">
                    {loadingStats ? 'Loading Strava routes...' : 'Select a year to view Maps Report.'}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={handleDownloadPng}
                disabled={exporting || !yearData}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-white text-black hover:bg-zinc-200 disabled:opacity-40 text-sm font-bold transition-colors"
              >
                <Download className="w-4 h-4" />
                {exporting ? 'Rendering PNG...' : `Download Report PNG (${formatSpec.shortLabel})`}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Offscreen canonical export node */}
      {yearData && (
        <div
          aria-hidden="true"
          style={{ position: 'fixed', left: '-99999px', top: 0, pointerEvents: 'none' }}
        >
          <div
            ref={exportNodeRef}
            style={{
              width: `${formatSpec.canvasWidth}px`,
              height: `${formatSpec.canvasHeight}px`,
            }}
          >
            <MapsReportCanvas
              title={reportTitle}
              periodLabel={periodLabel}
              routes={scopedRoutes}
              summary={summary}
              monthlyRecap={monthlyRecap}
              yearlyExtras={yearlyExtras}
              mapStyle={mapStyle}
              routeColor={routeColor}
              showBranding={showBranding}
              canvasWidth={formatSpec.canvasWidth}
              canvasHeight={formatSpec.canvasHeight}
            />
          </div>
        </div>
      )}
    </AppLayout>
  );
}
