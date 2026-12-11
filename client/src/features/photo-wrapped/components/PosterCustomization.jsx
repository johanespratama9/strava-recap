const LAYOUT_OPTIONS = [
  { id: 'classic-collage', label: 'Classic Collage', desc: 'Balanced perimeter stats & routes' },
  { id: 'minimal-editorial', label: 'Minimal Editorial', desc: 'Clean whitespace & subtle type' },
  { id: 'performance-focus', label: 'Performance Focus', desc: 'Bold numbers & athletic card' },
];

const ROUTE_MODES = [
  { id: 'spider-web', label: 'Spider-Web Ring', desc: 'All routes around face center' },
  { id: 'collage', label: 'Route Collage', desc: 'Perimeter orange GPS outlines' },
  { id: 'overlay', label: 'Full-Year Overlay', desc: 'All year routes on one map' },
  { id: 'collection', label: 'Mini Collection', desc: 'Strava-style mini maps with distance & pace' },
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

function SliderField({ label, value, min, max, step = 1, unit = '', onChange }) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="text-zinc-400 font-medium">{label}</span>
        <span className="text-zinc-200 font-semibold tabular-nums">
          {value}
          {unit}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-[#FC4C02] cursor-pointer"
      />
    </div>
  );
}

export function PosterCustomization({ layout, onLayoutChange, customization, onChange }) {
  const update = (key, value) => onChange({ ...customization, [key]: value });
  const updateMany = (patch) => onChange({ ...customization, ...patch });
  const showRoutes = customization.showRoutes !== false;
  const showPhoto = customization.showPhoto !== false;

  return (
    <div className="space-y-5">
      {/* Layout Presets */}
      <div className="space-y-2">
        <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
          3. Poster Layout
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {LAYOUT_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onLayoutChange(opt.id)}
              className={`rounded-xl border p-3 text-left transition-colors ${
                layout === opt.id
                  ? 'border-[#FC4C02] bg-[#FC4C02]/15 text-white'
                  : 'border-zinc-800 bg-[#1D1D1D] text-zinc-300 hover:border-zinc-700'
              }`}
            >
              <p className="text-xs font-bold">{opt.label}</p>
              <p className="text-[11px] text-zinc-400 mt-0.5 leading-snug">{opt.desc}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Explicit Choose With Map or Without Map */}
      <div className="rounded-2xl border border-zinc-800 bg-[#1D1D1D]/60 p-4 space-y-4">
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
            GPS Route Map on Poster
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => updateMany({ showPhoto: true, showRoutes: true })}
              className={`px-3 py-2 rounded-xl border text-xs font-semibold transition-colors ${
                showPhoto && showRoutes
                  ? 'border-[#FC4C02] bg-[#FC4C02] text-white'
                  : 'border-zinc-800 bg-[#141414] text-zinc-400 hover:text-white'
              }`}
            >
              With GPS Map
            </button>
            <button
              type="button"
              onClick={() => updateMany({ showPhoto: true, showRoutes: false })}
              className={`px-3 py-2 rounded-xl border text-xs font-semibold transition-colors ${
                showPhoto && !showRoutes
                  ? 'border-[#FC4C02] bg-[#FC4C02] text-white'
                  : 'border-zinc-800 bg-[#141414] text-zinc-400 hover:text-white'
              }`}
            >
              No Map (Photo Only)
            </button>
            <button
              type="button"
              onClick={() => updateMany({ showPhoto: false, showRoutes: true })}
              className={`px-3 py-2 rounded-xl border text-xs font-semibold transition-colors ${
                !showPhoto && showRoutes
                  ? 'border-[#FC4C02] bg-[#FC4C02] text-white'
                  : 'border-zinc-800 bg-[#141414] text-zinc-400 hover:text-white'
              }`}
            >
              Map Only (No Photo)
            </button>
          </div>
        </div>

        {showRoutes && (
          <>
            <div className="grid grid-cols-2 gap-2">
              {ROUTE_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => update('routeMode', m.id)}
                  className={`rounded-xl border p-2.5 text-left transition-colors ${
                    (customization.routeMode || 'spider-web') === m.id
                      ? 'border-[#FC4C02] bg-[#FC4C02]/15 text-white'
                      : 'border-zinc-800 bg-[#141414] text-zinc-300 hover:border-zinc-700'
                  }`}
                >
                  <p className="text-xs font-bold">{m.label}</p>
                  <p className="text-[10px] text-zinc-400 mt-0.5">{m.desc}</p>
                </button>
              ))}
            </div>

            {/* Face Safe Center Zone Controls */}
            {((customization.routeMode || 'spider-web') === 'spider-web' ||
              customization.routeMode === 'overlay') && (
              <div className="rounded-xl border border-zinc-800 bg-[#141414] p-3 space-y-2.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#FC4C02]">
                  Center Face Safe Zone (Anti-Cover)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <SliderField
                    label="Face Clear Radius"
                    value={customization.safeRadius ?? 24}
                    min={0}
                    max={45}
                    unit="%"
                    onChange={(v) => update('safeRadius', v)}
                  />
                  <SliderField
                    label="Center X"
                    value={customization.safeX ?? 50}
                    min={15}
                    max={85}
                    unit="%"
                    onChange={(v) => update('safeX', v)}
                  />
                  <SliderField
                    label="Center Y"
                    value={customization.safeY ?? 38}
                    min={15}
                    max={80}
                    unit="%"
                    onChange={(v) => update('safeY', v)}
                  />
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <span className="text-[11px] text-zinc-400 font-medium">Activity Filter</span>
              <div className="flex flex-wrap gap-1.5">
                {ACTIVITY_FILTERS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => update('activityFilter', f.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                      (customization.activityFilter || 'all') === f.id
                        ? 'bg-[#FC4C02] text-white'
                        : 'bg-[#141414] text-zinc-400 hover:text-white'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <SliderField
                label="Route Opacity"
                value={customization.routeOpacity ?? 80}
                min={20}
                max={100}
                unit="%"
                onChange={(v) => update('routeOpacity', v)}
              />
              <div className="space-y-1.5">
                <span className="text-xs text-zinc-400 font-medium">Route Color</span>
                <div className="flex items-center gap-2.5">
                  {ROUTE_COLORS.map((c) => (
                    <button
                      key={c.value}
                      type="button"
                      title={c.label}
                      aria-label={`Select ${c.label}`}
                      onClick={() => update('routeColor', c.value)}
                      className={`w-8 h-8 sm:w-6 sm:h-6 rounded-full border-2 transition-transform ${
                        (customization.routeColor || '#FC4C02') === c.value
                          ? 'border-white scale-110'
                          : 'border-zinc-700'
                      }`}
                      style={{ backgroundColor: c.value }}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-zinc-800">
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-zinc-400 mr-1">Density:</span>
                {['low', 'medium', 'high'].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => update('routeDensity', d)}
                    className={`px-2 py-1 rounded-lg text-[11px] font-semibold capitalize ${
                      (customization.routeDensity || 'medium') === d
                        ? 'bg-[#FC4C02] text-white'
                        : 'bg-[#141414] text-zinc-400 hover:text-white'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5">
                <span className="text-xs text-zinc-400 mr-1">Size:</span>
                {['sm', 'md', 'lg'].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => update('routeSize', s)}
                    className={`px-2 py-1 rounded-lg text-[11px] font-semibold uppercase ${
                      (customization.routeSize || 'md') === s
                        ? 'bg-[#FC4C02] text-white'
                        : 'bg-[#141414] text-zinc-400 hover:text-white'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}
      </div>

      {/* Photo Crop & Tone */}
      <div className="rounded-2xl border border-zinc-800 bg-[#1D1D1D]/60 p-4 space-y-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
          Photo Crop & Tone
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <SliderField
            label="Zoom"
            value={customization.zoom}
            min={1}
            max={2.2}
            step={0.05}
            unit="x"
            onChange={(v) => update('zoom', v)}
          />
          <SliderField
            label="Horizontal Pos"
            value={customization.posX}
            min={0}
            max={100}
            unit="%"
            onChange={(v) => update('posX', v)}
          />
          <SliderField
            label="Vertical Pos"
            value={customization.posY}
            min={0}
            max={100}
            unit="%"
            onChange={(v) => update('posY', v)}
          />
          <SliderField
            label="Brightness"
            value={customization.brightness}
            min={60}
            max={140}
            unit="%"
            onChange={(v) => update('brightness', v)}
          />
          <SliderField
            label="Contrast"
            value={customization.contrast}
            min={70}
            max={140}
            unit="%"
            onChange={(v) => update('contrast', v)}
          />
          <SliderField
            label="Dark Overlay"
            value={customization.overlayIntensity}
            min={0}
            max={80}
            unit="%"
            onChange={(v) => update('overlayIntensity', v)}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-zinc-800">
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-zinc-400 mr-1">Stats:</span>
            {['minimal', 'standard', 'dense'].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => update('density', d)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold capitalize ${
                  customization.density === d
                    ? 'bg-[#FC4C02] text-white'
                    : 'bg-[#141414] text-zinc-400 hover:text-white'
                }`}
              >
                {d}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-4">
            <label className="inline-flex items-center gap-2 text-xs text-zinc-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={customization.showStats !== false}
                onChange={(e) => update('showStats', e.target.checked)}
                className="rounded border-zinc-700 bg-[#141414] text-[#FC4C02] focus:ring-[#FC4C02]"
              />
              <span>Show Stats</span>
            </label>

            <label className="inline-flex items-center gap-2 text-xs text-zinc-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={customization.showBranding !== false}
                onChange={(e) => update('showBranding', e.target.checked)}
                className="rounded border-zinc-700 bg-[#141414] text-[#FC4C02] focus:ring-[#FC4C02]"
              />
              <span>Show Branding</span>
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}
