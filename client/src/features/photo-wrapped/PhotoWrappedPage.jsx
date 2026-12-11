import { useCallback, useEffect, useRef, useState } from 'react';
import { Download, RefreshCw, Sparkles } from 'lucide-react';
import { api } from '../../services/api.js';
import { AppLayout } from '../../layouts/AppLayout.jsx';
import { useToast } from '../../components/Toast.jsx';
import { EXPORT_FORMATS, renderNodeToPngBlob, triggerDownload } from '../wrapped/exportWrapped.js';
import { YearSelector } from './components/YearSelector.jsx';
import { PhotoUploader } from './components/PhotoUploader.jsx';
import { PosterCustomization } from './components/PosterCustomization.jsx';
import { PosterCanvas } from './components/PosterCanvas.jsx';

const DEFAULT_CUSTOMIZATION = {
  zoom: 1,
  posX: 50,
  posY: 35,
  brightness: 100,
  contrast: 105,
  overlayIntensity: 38,
  orangeIntensity: 80,
  density: 'standard',
  showBranding: true,
  showStats: true,
  showPhoto: true,
  showRoutes: true,
  routeMode: 'spider-web',
  activityFilter: 'all',
  routeColor: '#FC4C02',
  routeOpacity: 80,
  routeDensity: 'medium',
  routeSize: 'md',
  routeRotation: true,
  safeX: 50,
  safeY: 38,
  safeRadius: 24,
};

export function PhotoWrappedPage() {
  const { showToast } = useToast();

  const [years, setYears] = useState([]);
  const [selectedYear, setSelectedYear] = useState(null);
  const [yearData, setYearData] = useState(null);
  const [loadingYears, setLoadingYears] = useState(true);
  const [loadingStats, setLoadingStats] = useState(false);

  const [photoPreviewUrl, setPhotoPreviewUrl] = useState('');
  const [photoWrappedId, setPhotoWrappedId] = useState(null);
  const [uploading, setUploading] = useState(false);

  const [layout, setLayout] = useState('classic-collage');
  const [exportFormat, setExportFormat] = useState('story');
  const [customization, setCustomization] = useState(DEFAULT_CUSTOMIZATION);
  const [generated, setGenerated] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [exporting, setExporting] = useState(false);

  const previewContainerRef = useRef(null);
  const exportNodeRef = useRef(null);
  const [previewScale, setPreviewScale] = useState(0.65);

  const formatSpec = EXPORT_FORMATS[exportFormat] || EXPORT_FORMATS.story;

  // Revoke temporary object URL on unmount or replace
  useEffect(() => {
    return () => {
      if (photoPreviewUrl && photoPreviewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(photoPreviewUrl);
      }
    };
  }, [photoPreviewUrl]);

  // Responsive scale for the canonical 540px poster preview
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

  // Load available synchronized years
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
          setSelectedYear(avail[0]); // latest available year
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

  // Fetch statistics + polylines whenever selectedYear changes
  const fetchYearStats = useCallback(
    async (y) => {
      if (!y) return;
      setLoadingStats(true);
      try {
        const res = await api.get(`/photo-wrapped/${y}/statistics`);
        setYearData(res.data?.data || null);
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

  const handleFileSelect = async (file) => {
    const nextBlobUrl = URL.createObjectURL(file);
    if (photoPreviewUrl && photoPreviewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(photoPreviewUrl);
    }
    setPhotoPreviewUrl(nextBlobUrl);
    setUploading(true);

    try {
      const formData = new FormData();
      formData.append('photo', file);
      formData.append('year', String(selectedYear || 2026));
      const res = await api.post('/photo-wrapped/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setPhotoWrappedId(res.data?.data?.id || null);
      showToast('Photo uploaded! Click Generate Photo Recap to finalize.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleRemovePhoto = async () => {
    if (photoPreviewUrl && photoPreviewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(photoPreviewUrl);
    }
    setPhotoPreviewUrl('');
    setGenerated(false);
    if (photoWrappedId) {
      try {
        await api.delete(`/photo-wrapped/${photoWrappedId}`);
      } catch {
        // ignore cleanup error
      }
      setPhotoWrappedId(null);
    }
  };

  const handleGenerate = async () => {
    const isMapOnly = customization.showPhoto === false;
    if (!selectedYear) {
      showToast('Please select a year with synchronized Strava data.', 'error');
      return;
    }
    if (!photoPreviewUrl && !isMapOnly) {
      showToast('Please upload a personal photo first.', 'error');
      return;
    }
    setGenerating(true);
    try {
      const res = await api.post('/photo-wrapped/generate', {
        photoWrappedId: photoWrappedId || undefined,
        year: selectedYear,
        layout,
        exportFormat,
        customization,
      });
      if (res.data?.data) {
        setYearData(res.data.data);
      }
      setGenerated(true);
      showToast(`Photo Recap ${selectedYear} generated!`, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setGenerating(false);
    }
  };

  const handleDownloadPng = async () => {
    const isMapOnly = customization.showPhoto === false;
    if (!exportNodeRef.current || (!photoPreviewUrl && !isMapOnly)) {
      showToast('Upload a photo or switch to Map Only, then generate your poster first.', 'error');
      return;
    }
    setExporting(true);
    try {
      const blob = await renderNodeToPngBlob(exportNodeRef.current, exportFormat);
      triggerDownload(blob, `strava-photo-wrapped-${selectedYear}-${exportFormat}.png`);
      showToast('High-resolution PNG downloaded!', 'success');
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
            POSTER STUDIO
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight mt-1">
            Photo Recap
          </h1>
          <p className="text-sm text-zinc-400 mt-1">Your year. Your photo. Your miles.</p>
        </div>

        {/* Two-column Desktop / Single-column Mobile */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Controls */}
          <div className="lg:col-span-6 space-y-6 rounded-2xl border border-zinc-800/80 bg-[#141414] p-4 sm:p-6">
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

            <PhotoUploader
              previewUrl={photoPreviewUrl}
              onFileSelect={handleFileSelect}
              onRemove={handleRemovePhoto}
              uploading={uploading}
              onError={(msg) => showToast(msg, 'error')}
            />

            <PosterCustomization
              layout={layout}
              onLayoutChange={setLayout}
              customization={customization}
              onChange={setCustomization}
            />

            <div className="pt-2 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handleGenerate}
                disabled={
                  generating ||
                  loadingStats ||
                  !selectedYear ||
                  (!photoPreviewUrl && customization.showPhoto !== false)
                }
                className="flex-1 inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#FC4C02] hover:bg-[#e54502] disabled:opacity-45 text-sm font-bold shadow-lg shadow-[#FC4C02]/20 transition-all"
              >
                <Sparkles className="w-4 h-4" />
                {generating
                  ? 'Generating...'
                  : generated
                    ? 'Regenerate Poster'
                    : 'Generate Photo Recap'}
              </button>
            </div>
          </div>

          {/* Right Column: Live Poster Preview & Export */}
          <div className="lg:col-span-6 lg:sticky lg:top-24 space-y-4">
            <div className="rounded-2xl border border-zinc-800/80 bg-[#141414] p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-base font-bold">Poster Preview</h2>
                  <p className="text-xs text-zinc-400">
                    {formatSpec.width}×{formatSpec.height} px • Exact export match
                  </p>
                </div>

                {/* Format Switcher */}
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

              {/* Scaled Canonical Canvas */}
              <div
                ref={previewContainerRef}
                className="w-full flex items-center justify-center bg-[#090909] rounded-xl p-3 border border-zinc-800/70 min-h-[260px] sm:min-h-[340px]"
              >
                {yearData?.stats ? (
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
                      <PosterCanvas
                        photoUrl={photoPreviewUrl}
                        year={selectedYear}
                        stats={yearData.stats}
                        records={yearData.records}
                        routes={yearData.routes}
                        routeStats={yearData.routeStats}
                        layout={layout}
                        customization={customization}
                        canvasWidth={formatSpec.canvasWidth}
                        canvasHeight={formatSpec.canvasHeight}
                      />
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-zinc-500">
                    {loadingStats
                      ? 'Loading Strava statistics...'
                      : 'Select a year and upload a photo to preview.'}
                  </p>
                )}
              </div>

              {/* Export Actions */}
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleDownloadPng}
                  disabled={
                    exporting ||
                    !yearData?.stats ||
                    (!photoPreviewUrl && customization.showPhoto !== false)
                  }
                  className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-white text-black hover:bg-zinc-200 disabled:opacity-40 text-sm font-bold transition-colors"
                >
                  <Download className="w-4 h-4" />
                  {exporting ? 'Rendering PNG...' : `Download PNG (${formatSpec.shortLabel})`}
                </button>

                {generated && (
                  <button
                    type="button"
                    onClick={handleGenerate}
                    disabled={generating}
                    className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl border border-zinc-700 bg-[#1D1D1D] hover:bg-zinc-800 text-xs font-semibold"
                  >
                    <RefreshCw className="w-4 h-4" />
                    Update
                  </button>
                )}
              </div>
            </div>

            {/* Full-Year GPS Route Telemetry Summary */}
            {yearData?.routeStats && (
              <div className="rounded-2xl border border-zinc-800/80 bg-[#141414] p-4 grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                <div className="rounded-xl bg-[#1D1D1D] p-3">
                  <p className="text-zinc-400 uppercase tracking-wider text-[10px]">GPS Routes</p>
                  <p className="font-display text-lg font-bold text-[#FC4C02] mt-0.5 tabular-nums">
                    {yearData.routeStats.totalGpsActivities}
                  </p>
                </div>
                <div className="rounded-xl bg-[#1D1D1D] p-3">
                  <p className="text-zinc-400 uppercase tracking-wider text-[10px]">GPS Distance</p>
                  <p className="font-display text-lg font-bold text-white mt-0.5 tabular-nums">
                    {yearData.routeStats.totalGpsDistanceKm} km
                  </p>
                </div>
                <div className="col-span-2 sm:col-span-1 rounded-xl bg-[#1D1D1D] p-3">
                  <p className="text-zinc-400 uppercase tracking-wider text-[10px]">Longest GPS</p>
                  <p className="font-display text-lg font-bold text-white mt-0.5 tabular-nums">
                    {yearData.routeStats.longestGpsActivity
                      ? `${yearData.routeStats.longestGpsActivity.distanceKm} km`
                      : '—'}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Offscreen canonical 540px export node (exported at pixelRatio: 2 => 1080px) */}
      {yearData?.stats && (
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
            <PosterCanvas
              photoUrl={photoPreviewUrl}
              year={selectedYear}
              stats={yearData.stats}
              records={yearData.records}
              routes={yearData.routes}
              routeStats={yearData.routeStats}
              layout={layout}
              customization={customization}
              canvasWidth={formatSpec.canvasWidth}
              canvasHeight={formatSpec.canvasHeight}
            />
          </div>
        </div>
      )}
    </AppLayout>
  );
}
