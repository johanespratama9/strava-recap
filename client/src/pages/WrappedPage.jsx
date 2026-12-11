import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FileArchive,
  Share2,
  X,
} from 'lucide-react';
import { api } from '../services/api.js';
import { useToast } from '../components/Toast.jsx';
import { SlideRenderer } from '../features/wrapped/SlideRenderer.jsx';
import {
  EXPORT_FORMATS,
  downloadAllSlidesAsZip,
  renderNodeToPngBlob,
  triggerDownload,
} from '../features/wrapped/exportWrapped.js';

export function WrappedPage() {
  const { year = '2026' } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [wrapped, setWrapped] = useState(null);
  const [loading, setLoading] = useState(true);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [exportFormat, setExportFormat] = useState('story');
  const [exporting, setExporting] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [scale, setScale] = useState(1);

  const touchStartX = useRef(null);
  const exportRefs = useRef({});

  const formatSpec = EXPORT_FORMATS[exportFormat] || EXPORT_FORMATS.story;

  // Compute responsive scale so the canonical 540px canvas fits any screen identically to export
  useEffect(() => {
    const updateScale = () => {
      const availW = Math.max(240, window.innerWidth - 24);
      const availH = Math.max(280, window.innerHeight - 172);
      const nextScale = Math.min(availW / formatSpec.canvasWidth, availH / formatSpec.canvasHeight, 1);
      setScale(nextScale);
    };
    updateScale();
    window.addEventListener('resize', updateScale);
    return () => window.removeEventListener('resize', updateScale);
  }, [formatSpec.canvasWidth, formatSpec.canvasHeight]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get(`/wrapped/${year}`)
      .then((res) => {
        if (active) {
          setWrapped(res.data?.data || null);
          setCurrentIdx(0);
        }
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [year, showToast]);

  const slides = wrapped?.slides || [];
  const totalSlides = slides.length;

  const goNext = useCallback(() => {
    setCurrentIdx((idx) => Math.min(totalSlides - 1, idx + 1));
  }, [totalSlides]);

  const goPrev = useCallback(() => {
    setCurrentIdx((idx) => Math.max(0, idx - 1));
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      } else if (e.key === 'Escape') {
        navigate('/dashboard');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goNext, goPrev, navigate]);

  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e) => {
    if (touchStartX.current === null) return;
    const diff = touchStartX.current - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 50) {
      if (diff > 0) goNext();
      else goPrev();
    }
    touchStartX.current = null;
  };

  const handleDownloadSlide = async (slide) => {
    const node = exportRefs.current[slide.id];
    if (!node) return;
    setExporting(true);
    try {
      const blob = await renderNodeToPngBlob(node, exportFormat);
      triggerDownload(blob, `strava-wrapped-${year}-${slide.id}-${exportFormat}.png`);
      showToast('Slide image downloaded!', 'success');
    } catch (err) {
      showToast('Failed to export image: ' + err.message, 'error');
    } finally {
      setExporting(false);
    }
  };

  const handleDownloadZip = async () => {
    if (!slides.length) return;
    setExporting(true);
    try {
      await downloadAllSlidesAsZip(exportRefs.current, slides, year, exportFormat);
      showToast('All 11 slides downloaded as ZIP!', 'success');
    } catch (err) {
      showToast('Failed to generate ZIP: ' + err.message, 'error');
    } finally {
      setExporting(false);
    }
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-[#090909] text-white flex flex-col items-center justify-center gap-4">
        <div className="w-12 h-12 rounded-full border-4 border-zinc-800 border-t-[#FC4C02] animate-spin" />
        <p className="font-display text-lg font-semibold">Building your {year} story...</p>
      </div>
    );
  }

  if (!slides.length) {
    return (
      <div className="fixed inset-0 bg-[#090909] text-white flex flex-col items-center justify-center p-6 text-center space-y-4">
        <p className="font-display text-2xl font-bold">No Recap Data Available</p>
        <p className="text-sm text-zinc-400">Sync your Strava activities first to generate your story.</p>
        <button
          onClick={() => navigate('/dashboard')}
          className="px-6 py-3 rounded-full bg-[#FC4C02] text-sm font-semibold"
        >
          Back to Dashboard
        </button>
      </div>
    );
  }

  const currentSlide = slides[currentIdx];
  const summarySlide = slides[slides.length - 1];
  const scaledWidth = Math.round(formatSpec.canvasWidth * scale);
  const scaledHeight = Math.round(formatSpec.canvasHeight * scale);

  return (
    <div
      className="fixed inset-0 bg-[#090909] text-white flex flex-col items-center justify-between py-3 px-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] overflow-hidden"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Top Progress & Controls */}
      <div className="w-full max-w-[540px] z-30 space-y-2.5 shrink-0">
        <div className="flex items-center gap-1.5">
          {slides.map((s, idx) => (
            <button
              key={s.id}
              onClick={() => setCurrentIdx(idx)}
              aria-label={`Go to slide ${idx + 1}`}
              className="h-1.5 flex-1 rounded-full bg-white/25 overflow-hidden"
            >
              <div
                className={`h-full transition-all duration-300 ${
                  idx <= currentIdx ? 'bg-white w-full' : 'w-0'
                }`}
              />
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="inline-flex items-center justify-center gap-1.5 px-3 min-h-[44px] sm:min-h-[36px] rounded-full bg-[#1D1D1D] border border-zinc-800 text-xs font-semibold hover:bg-zinc-800 transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
            <span className="hidden xs:inline sm:inline">Exit</span>
          </button>

          {/* Live Format Selector so Preview == Export */}
          <div className="flex items-center gap-1 rounded-full bg-[#141414] border border-zinc-800 p-1">
            {Object.entries(EXPORT_FORMATS).map(([key, fmt]) => (
              <button
                key={key}
                type="button"
                onClick={() => setExportFormat(key)}
                className={`px-2.5 min-h-[36px] sm:min-h-0 sm:py-1 rounded-full text-[11px] font-semibold transition-colors ${
                  exportFormat === key
                    ? 'bg-[#FC4C02] text-white'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {fmt.shortLabel}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowExportMenu((v) => !v)}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 min-h-[44px] sm:min-h-[36px] rounded-full bg-[#1D1D1D] border border-zinc-800 text-xs font-semibold hover:bg-zinc-800 transition-colors shrink-0"
          >
            <Share2 className="w-4 h-4" />
            <span className="hidden xs:inline sm:inline">Export</span>
          </button>
        </div>
      </div>

      {/* Exact Canonical Preview Stage (Scaled 1:1 with Export Output) */}
      <div className="flex-1 flex items-center justify-center w-full min-h-0">
        <div
          style={{ width: `${scaledWidth}px`, height: `${scaledHeight}px` }}
          className="relative rounded-2xl overflow-hidden shadow-2xl border border-zinc-800"
        >
          <div
            style={{
              width: `${formatSpec.canvasWidth}px`,
              height: `${formatSpec.canvasHeight}px`,
              transform: `scale(${scale})`,
              transformOrigin: 'top left',
            }}
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={`${currentSlide.id}-${exportFormat}`}
                initial={{ opacity: 0, x: 30 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -30 }}
                transition={{ duration: 0.25, ease: 'easeOut' }}
                className="w-full h-full"
              >
                <SlideRenderer slide={currentSlide} animate />
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Bottom Prev/Next Controls */}
      <div className="w-full max-w-[540px] z-30 flex items-center justify-between gap-2 shrink-0 pt-2">
        <button
          type="button"
          onClick={goPrev}
          disabled={currentIdx === 0}
          aria-label="Previous slide"
          className="inline-flex items-center justify-center gap-1.5 px-4 min-h-[44px] rounded-full bg-[#141414] border border-zinc-800 disabled:opacity-30 hover:bg-[#1D1D1D] text-xs font-semibold transition-all"
        >
          <ChevronLeft className="w-4 h-4" />
          Prev
        </button>

        {currentIdx === totalSlides - 1 ? (
          <button
            type="button"
            onClick={() => setShowExportMenu(true)}
            className="inline-flex items-center justify-center gap-2 px-4 sm:px-5 min-h-[44px] rounded-full bg-[#FC4C02] hover:bg-[#e54502] text-xs font-bold shadow-xl transition-all"
          >
            <Download className="w-4 h-4" />
            SHARE YOUR YEAR
          </button>
        ) : (
          <span className="text-xs text-zinc-500 font-medium tabular-nums">
            Slide {currentIdx + 1} of {totalSlides}
          </span>
        )}

        <button
          type="button"
          onClick={goNext}
          disabled={currentIdx === totalSlides - 1}
          aria-label="Next slide"
          className="inline-flex items-center justify-center gap-1.5 px-4 min-h-[44px] rounded-full bg-[#141414] border border-zinc-800 disabled:opacity-30 hover:bg-[#1D1D1D] text-xs font-semibold transition-all"
        >
          Next
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Export Drawer / Modal */}
      {showExportMenu && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-[#141414] p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold">Export Recap {year}</h3>
              <button
                onClick={() => setShowExportMenu(false)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-[#1D1D1D]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Image Format
              </label>
              <div className="grid grid-cols-1 gap-2">
                {Object.entries(EXPORT_FORMATS).map(([key, fmt]) => (
                  <button
                    key={key}
                    onClick={() => setExportFormat(key)}
                    className={`flex items-center justify-between px-4 py-2.5 rounded-xl border text-sm font-medium transition-colors ${
                      exportFormat === key
                        ? 'border-[#FC4C02] bg-[#FC4C02]/15 text-white'
                        : 'border-zinc-800 bg-[#1D1D1D] text-zinc-300 hover:border-zinc-700'
                    }`}
                  >
                    <span>{fmt.label}</span>
                    <span className="text-xs text-zinc-400">
                      {fmt.width}×{fmt.height}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2.5 pt-2">
              <button
                onClick={() => handleDownloadSlide(currentSlide)}
                disabled={exporting}
                className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#FC4C02] hover:bg-[#e54502] disabled:opacity-50 text-sm font-semibold transition-colors"
              >
                <Download className="w-4 h-4" />
                {exporting ? 'Rendering PNG...' : `Download Current Slide (#${currentSlide.number})`}
              </button>

              <button
                onClick={() => handleDownloadSlide(summarySlide)}
                disabled={exporting}
                className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-zinc-700 bg-[#1D1D1D] hover:bg-zinc-800 disabled:opacity-50 text-sm font-semibold transition-colors"
              >
                <Share2 className="w-4 h-4" />
                Download Final Summary Card
              </button>

              <button
                onClick={handleDownloadZip}
                disabled={exporting}
                className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-zinc-700 bg-[#1D1D1D] hover:bg-zinc-800 disabled:opacity-50 text-sm font-semibold transition-colors"
              >
                <FileArchive className="w-4 h-4" />
                Download All 11 Slides (ZIP)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Offscreen canonical 540px export containers (exported at pixelRatio: 2 => 1080px) */}
      <div
        aria-hidden="true"
        style={{ position: 'fixed', left: '-99999px', top: 0, pointerEvents: 'none' }}
      >
        {slides.map((s) => (
          <div
            key={s.id}
            ref={(el) => {
              exportRefs.current[s.id] = el;
            }}
            style={{
              width: `${formatSpec.canvasWidth}px`,
              height: `${formatSpec.canvasHeight}px`,
            }}
          >
            <SlideRenderer slide={s} animate={false} />
          </div>
        ))}
      </div>
    </div>
  );
}
