export function StatisticOverlay({
  label,
  value,
  sublabel,
  align = 'left',
  size = 'md',
  accentColor = '#FFFFFF',
}) {
  const alignClass =
    align === 'right' ? 'text-right items-end' : align === 'center' ? 'text-center items-center' : 'text-left items-start';

  const valueSizeClass =
    size === 'xl'
      ? 'text-4xl leading-none'
      : size === 'lg'
        ? 'text-3xl leading-none'
        : size === 'sm'
          ? 'text-xl leading-tight'
          : 'text-2xl leading-none';

  return (
    <div className={`flex flex-col ${alignClass} drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]`}>
      <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/75">
        {label}
      </span>
      <span
        className={`font-display font-bold tracking-tight tabular-nums mt-0.5 ${valueSizeClass}`}
        style={{ color: accentColor }}
      >
        {value}
      </span>
      {sublabel ? (
        <span className="text-[10px] text-white/70 font-medium mt-0.5">{sublabel}</span>
      ) : null}
    </div>
  );
}
