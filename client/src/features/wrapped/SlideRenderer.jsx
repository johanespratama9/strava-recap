import { Bar, BarChart, Cell, ResponsiveContainer, XAxis } from 'recharts';
import { Award, Calendar, Clock, Flame, Mountain, Route, Sparkles, Trophy } from 'lucide-react';
import { CountUpNumber } from '../../components/CountUpNumber.jsx';
import { AthleteAvatar } from '../../components/AthleteAvatar.jsx';
import { formatDateShort, formatDuration, formatRecordValue } from '../../utils/formatters.js';

export const THEME_GRADIENTS = {
  'orange-dark': 'from-[#FC4C02] via-[#8a2300] to-[#090909]',
  'electric-blue': 'from-[#0066FF] via-[#003399] to-[#090909]',
  'purple-violet': 'from-[#7C3AED] via-[#4C1D95] to-[#090909]',
  'lime-emerald': 'from-[#10B981] via-[#065F46] to-[#090909]',
  'sunset-amber': 'from-[#F59E0B] via-[#B45309] to-[#090909]',
  'pink-magenta': 'from-[#EC4899] via-[#9D174D] to-[#090909]',
  'orange-fire': 'from-[#FF5500] via-[#C2410C] to-[#141414]',
  'cobalt-cyan': 'from-[#06B6D4] via-[#1E3A8A] to-[#090909]',
  'gold-yellow': 'from-[#EAB308] via-[#854D0E] to-[#090909]',
  'indigo-neon': 'from-[#6366F1] via-[#312E81] to-[#090909]',
  'strava-signature': 'from-[#FC4C02] via-[#1D1D1D] to-[#090909]',
};

export function SlideRenderer({ slide, animate = true }) {
  const gradient = THEME_GRADIENTS[slide.theme] || THEME_GRADIENTS['orange-dark'];
  const { data } = slide;

  return (
    <div
      className={`relative w-full h-full bg-gradient-to-br ${gradient} text-white flex flex-col justify-between p-9 overflow-hidden select-none`}
    >
      {/* Subtle ambient glow */}
      <div className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-white/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-black/40 blur-3xl" />

      {/* Elevation silhouette on slide 5 */}
      {slide.id === 'elevation' && (
        <svg
          viewBox="0 0 800 220"
          preserveAspectRatio="none"
          className="pointer-events-none absolute bottom-0 left-0 w-full h-44 opacity-20"
        >
          <path
            d="M0,220 L0,160 L110,95 L220,140 L340,40 L470,120 L590,25 L710,105 L800,60 L800,220 Z"
            fill="currentColor"
          />
        </svg>
      )}

      {/* Top Header */}
      <div className="relative z-10 space-y-2">
        <div className="flex items-center justify-between text-xs uppercase tracking-[0.22em] text-white/75 font-semibold">
          <span>STRAVA RECAP {data?.year || 2026}</span>
          <span>{String(slide.number).padStart(2, '0')} / 11</span>
        </div>
        <h2 className="font-display text-4xl font-bold tracking-tight leading-none pt-2">
          {slide.title}
        </h2>
        <p className="text-base text-white/80 max-w-md">{slide.subtitle}</p>
      </div>

      {/* Main Slide Content */}
      <div className="relative z-10 my-auto py-4">
        {slide.id === 'intro' && (
          <div className="flex flex-col items-center text-center space-y-5">
            <AthleteAvatar
              src={data.profilePicture}
              name={data.athleteName}
              className="w-36 h-36 border-4 border-white/80 shadow-2xl"
              fallbackClassName="bg-white/15 text-white text-4xl"
            />
            <div>
              <p className="text-xs uppercase tracking-[0.25em] text-white/70">ATHLETE</p>
              <p className="font-display text-4xl font-bold mt-1">{data.athleteName}</p>
            </div>
          </div>
        )}

        {slide.id === 'distance' && (
          <div className="space-y-4">
            <p className="font-display text-6xl sm:text-7xl font-bold tracking-tight tabular-nums">
              {animate ? (
                <CountUpNumber value={data.totalDistanceKm} decimals={1} suffix=" KM" />
              ) : (
                `${Number(data.totalDistanceKm || 0).toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} KM`
              )}
            </p>
            <div className="inline-flex items-center gap-2 rounded-full bg-white/15 backdrop-blur-sm px-4 py-2 text-sm font-medium">
              <Route className="w-4 h-4" />
              <span>Average {data.averageDistanceKm} km per activity</span>
            </div>
          </div>
        )}

        {slide.id === 'activities' && (
          <div className="space-y-6">
            <div>
              <p className="font-display text-6xl sm:text-7xl font-bold tabular-nums">
                {animate ? <CountUpNumber value={data.totalActivities} /> : data.totalActivities}
              </p>
              <p className="text-lg text-white/80 font-medium mt-1">Total Activities</p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-2xl bg-black/25 backdrop-blur-sm p-4 border border-white/15">
                <p className="text-xs uppercase tracking-wider text-white/70">Active Days</p>
                <p className="font-display text-3xl font-bold mt-1 tabular-nums">
                  {data.activeDays}
                </p>
              </div>
              <div className="rounded-2xl bg-black/25 backdrop-blur-sm p-4 border border-white/15">
                <p className="text-xs uppercase tracking-wider text-white/70">Avg / Week</p>
                <p className="font-display text-3xl font-bold mt-1 tabular-nums">
                  {data.averagePerWeek}
                </p>
              </div>
            </div>
          </div>
        )}

        {slide.id === 'moving-time' && (
          <div className="space-y-4">
            <div className="flex items-baseline gap-3 flex-wrap">
              <span className="font-display text-6xl sm:text-7xl font-bold tabular-nums">
                {animate ? <CountUpNumber value={data.hours} /> : data.hours}
              </span>
              <span className="font-display text-2xl sm:text-3xl text-white/80 font-semibold">
                HOURS
              </span>
              <span className="font-display text-5xl sm:text-6xl font-bold tabular-nums">
                {data.minutes}
              </span>
              <span className="font-display text-2xl sm:text-3xl text-white/80 font-semibold">
                MIN
              </span>
            </div>
            <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2 text-sm">
              <Clock className="w-4 h-4" />
              <span>Pure moving time logged in motion</span>
            </div>
          </div>
        )}

        {slide.id === 'elevation' && (
          <div className="space-y-4">
            <p className="font-display text-6xl sm:text-7xl font-bold tabular-nums">
              {animate ? (
                <CountUpNumber value={data.totalElevationGain} suffix=" M" />
              ) : (
                `${Math.round(data.totalElevationGain || 0).toLocaleString()} M`
              )}
            </p>
            <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2 text-sm">
              <Mountain className="w-4 h-4" />
              <span>Total elevation climbed</span>
            </div>
          </div>
        )}

        {slide.id === 'monthly' && (
          <div className="space-y-5">
            <div className="h-44 sm:h-52 w-full rounded-2xl bg-black/25 p-3 border border-white/15">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.monthlyBreakdown || []}>
                  <XAxis dataKey="label" stroke="rgba(255,255,255,0.7)" fontSize={11} tickLine={false} axisLine={false} />
                  <Bar dataKey="distanceKm" radius={[4, 4, 0, 0]} isAnimationActive={animate}>
                    {(data.monthlyBreakdown || []).map((m) => (
                      <Cell
                        key={m.month}
                        fill={
                          m.month === data.highestDistanceMonth?.month
                            ? '#FFFFFF'
                            : 'rgba(255,255,255,0.45)'
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div className="rounded-xl bg-black/25 p-3 border border-white/10">
                <p className="text-[10px] uppercase text-white/70">Most Active</p>
                <p className="font-display text-lg font-bold mt-0.5">
                  {data.mostActiveMonth?.label || '—'}
                </p>
              </div>
              <div className="rounded-xl bg-black/25 p-3 border border-white/10">
                <p className="text-[10px] uppercase text-white/70">Peak Distance</p>
                <p className="font-display text-lg font-bold mt-0.5">
                  {data.highestDistanceMonth?.label || '—'}
                </p>
              </div>
              <div className="rounded-xl bg-black/25 p-3 border border-white/10">
                <p className="text-[10px] uppercase text-white/70">Quietest</p>
                <p className="font-display text-lg font-bold mt-0.5">
                  {data.lowestActivityMonth?.label || '—'}
                </p>
              </div>
            </div>
          </div>
        )}

        {slide.id === 'personality' && (
          <div className="space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Athlete Archetype</span>
            </div>
            <h3 className="font-display text-4xl sm:text-5xl font-bold leading-tight">
              {data.label}
            </h3>
            <p className="text-lg text-white/90 font-medium">{data.tagline}</p>
            <div className="rounded-2xl bg-black/25 border border-white/15 p-4 text-sm text-white/85">
              {data.reason}
            </div>
          </div>
        )}

        {slide.id === 'biggest-day' && (
          <div>
            {data.longestActivity ? (
              <div className="rounded-2xl bg-black/30 backdrop-blur-md border border-white/15 p-6 space-y-5">
                <div>
                  <p className="text-xs uppercase tracking-wider text-white/70 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5" />
                    {formatDateShort(data.longestActivity.startDateLocal)} •{' '}
                    {data.longestActivity.sportType}
                  </p>
                  <p className="font-display text-2xl sm:text-3xl font-bold mt-1">
                    {data.longestActivity.name}
                  </p>
                </div>
                <div className="grid grid-cols-3 gap-3 pt-4 border-t border-white/15">
                  <div>
                    <p className="text-xs text-white/70">Distance</p>
                    <p className="font-display text-2xl font-bold tabular-nums">
                      {data.longestActivity.distanceKm} km
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-white/70">Duration</p>
                    <p className="font-display text-2xl font-bold tabular-nums">
                      {formatDuration(data.longestActivity.movingTimeSeconds)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-white/70">Elevation</p>
                    <p className="font-display text-2xl font-bold tabular-nums">
                      {Math.round(data.longestActivity.elevationGain)} m
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-white/80">No distance-based activities recorded for this year.</p>
            )}
          </div>
        )}

        {slide.id === 'personal-records' && (
          <div>
            {data.records?.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {data.records.map((rec) => (
                  <div
                    key={rec.category}
                    className="rounded-xl bg-black/25 border border-white/15 p-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs text-white/75 truncate">{rec.label}</p>
                      <p className="text-[11px] text-white/55 truncate">{rec.activityName}</p>
                    </div>
                    <span className="font-display text-lg font-bold shrink-0 tabular-nums">
                      {formatRecordValue(rec)}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl bg-black/25 border border-white/15 p-6 flex items-center gap-3">
                <Trophy className="w-6 h-6 text-white/70" />
                <p className="text-sm text-white/80">
                  No verifiable personal records were recorded for this year.
                </p>
              </div>
            )}
          </div>
        )}

        {slide.id === 'breakdown' && (
          <div className="space-y-3">
            {data.distribution?.length > 0 ? (
              data.distribution.map((item) => (
                <div key={item.type} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm font-semibold">
                    <span>{item.type}</span>
                    <span className="tabular-nums">
                      {item.count} activities • {item.distanceKm} km ({item.percentage}%)
                    </span>
                  </div>
                  <div className="h-3 rounded-full bg-black/30 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-white transition-all duration-700"
                      style={{ width: `${Math.max(item.percentage, 4)}%` }}
                    />
                  </div>
                </div>
              ))
            ) : (
              <p className="text-white/80">No activities recorded yet.</p>
            )}
          </div>
        )}

        {slide.id === 'summary' && (
          <div className="rounded-3xl bg-black/35 backdrop-blur-md border border-white/20 p-6 space-y-5 shadow-2xl">
            <div className="flex items-center gap-3.5">
              <AthleteAvatar
                src={data.profilePicture}
                name={data.athleteName}
                className="w-14 h-14 border-2 border-white"
                fallbackClassName="bg-[#FC4C02] text-white text-xl"
              />
              <div>
                <p className="font-display text-xl font-bold">{data.athleteName}</p>
                <p className="text-xs text-white/75 flex items-center gap-1">
                  <Award className="w-3.5 h-3.5 text-[#FC4C02]" />
                  {data.personalityLabel}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-3 border-t border-white/15">
              <div>
                <p className="text-[11px] uppercase text-white/65">Total Distance</p>
                <p className="font-display text-2xl font-bold tabular-nums">
                  {Number(data.totalDistanceKm || 0).toLocaleString()} km
                </p>
              </div>
              <div>
                <p className="text-[11px] uppercase text-white/65">Activities</p>
                <p className="font-display text-2xl font-bold tabular-nums">
                  {data.totalActivities}
                </p>
              </div>
              <div>
                <p className="text-[11px] uppercase text-white/65">Moving Time</p>
                <p className="font-display text-2xl font-bold tabular-nums">
                  {formatDuration(data.totalMovingTimeSeconds)}
                </p>
              </div>
              <div>
                <p className="text-[11px] uppercase text-white/65">Elevation Gain</p>
                <p className="font-display text-2xl font-bold tabular-nums">
                  {Math.round(data.totalElevationGain || 0).toLocaleString()} m
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Subtle Watermark Footer */}
      <div className="relative z-10 flex items-center justify-between text-[11px] text-white/70 font-medium pt-2 border-t border-white/10">
        <span className="flex items-center gap-1.5">
          <Flame className="w-3.5 h-3.5 text-[#FC4C02]" />
          STRAVA RECAP {data?.year || 2026}
        </span>
        <span>Suka Suka Senang Sama Semua</span>
      </div>
    </div>
  );
}
