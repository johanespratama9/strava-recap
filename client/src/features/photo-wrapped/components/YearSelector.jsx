export function YearSelector({ years = [], selectedYear, onChange, disabled = false }) {
  if (!years.length) {
    return (
      <div className="rounded-xl border border-zinc-800 bg-[#1D1D1D] px-4 py-3 text-xs text-zinc-400">
        No synchronized Strava years found yet. Sync activities from your Dashboard first.
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
        1. Select Year
      </label>
      <div className="flex flex-wrap gap-2">
        {years.map((y) => (
          <button
            key={y}
            type="button"
            disabled={disabled}
            onClick={() => onChange(y)}
            className={`px-4 py-2 rounded-xl text-sm font-semibold border transition-colors ${
              selectedYear === y
                ? 'border-[#FC4C02] bg-[#FC4C02] text-white'
                : 'border-zinc-800 bg-[#1D1D1D] text-zinc-300 hover:border-zinc-700'
            }`}
          >
            {y}
          </button>
        ))}
      </div>
    </div>
  );
}
