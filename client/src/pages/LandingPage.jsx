import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  BarChart3,
  Flame,
  Globe,
  Lock,
  Share2,
  ShieldCheck,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth.jsx';
import { LANGUAGES, useLanguage } from '../hooks/useLanguage.jsx';

const FEATURE_ICONS = [BarChart3, Trophy, Zap, Activity, Sparkles, Share2];

export function LandingPage() {
  const { user, stravaConfigured } = useAuth();
  const { lang, setLang, t } = useLanguage();
  const [includePrivate, setIncludePrivate] = useState(false);

  const connectUrl = `/api/auth/strava${includePrivate ? '?private=true' : ''}`;

  return (
    <div className="min-h-screen bg-[#090909] text-white overflow-x-hidden">
      {/* Top Navbar */}
      <header className="border-b border-zinc-900 bg-[#090909]/85 backdrop-blur-xl sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 min-h-16 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="w-8 h-8 rounded-lg bg-[#FC4C02] flex items-center justify-center shrink-0">
              <Flame className="w-4 h-4 text-white" />
            </div>
            <span className="font-display font-bold tracking-tight text-sm sm:text-lg whitespace-nowrap">
              STRAVA <span className="text-[#FC4C02]">RECAP</span>
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 ml-auto">
            {/* Language Switcher */}
            <div
              className="inline-flex items-center rounded-full border border-zinc-800 bg-[#141414] p-0.5"
              role="group"
              aria-label="Language selector"
            >
              <Globe className="w-3.5 h-3.5 text-zinc-400 ml-2 mr-1 hidden sm:block" />
              {LANGUAGES.map((item) => (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => setLang(item.code)}
                  title={item.label}
                  className={`px-3 py-2 sm:px-2.5 sm:py-1 min-h-[36px] sm:min-h-0 rounded-full text-[11px] sm:text-xs font-semibold transition-colors ${
                    lang === item.code
                      ? 'bg-[#FC4C02] text-white'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <span className="sm:hidden">{item.short}</span>
                  <span className="hidden sm:inline">{item.label}</span>
                </button>
              ))}
            </div>

            {user ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 min-h-[44px] sm:min-h-0 py-2 rounded-full bg-[#FC4C02] hover:bg-[#e54502] text-xs sm:text-sm font-semibold transition-all whitespace-nowrap"
              >
                {t.navDashboard}
                <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </Link>
            ) : (
              <a
                href={connectUrl}
                className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 min-h-[44px] sm:min-h-0 py-2 rounded-full bg-[#FC4C02] hover:bg-[#e54502] text-xs sm:text-sm font-semibold transition-all whitespace-nowrap"
              >
                {t.navConnect}
              </a>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-10 pb-14 sm:pt-20 sm:pb-24 lg:pt-24 lg:pb-32">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[520px] sm:w-[780px] h-[320px] sm:h-[420px] rounded-full bg-[#FC4C02]/15 blur-[120px]" />
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-7 space-y-5 sm:space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-zinc-800 bg-[#141414] text-xs font-medium text-zinc-300">
              <Sparkles className="w-3.5 h-3.5 text-[#FC4C02]" />
              <span>{t.badge}</span>
            </div>

            <h1 className="font-display text-[clamp(2rem,8.5vw,4.5rem)] font-bold tracking-tight leading-[1.06]">
              {t.heroLine1}
              <br />
              {t.heroLine2}
              <br />
              <span className="text-[#FC4C02]">{t.heroHighlight}</span>
            </h1>

            <p className="text-base sm:text-lg lg:text-xl text-zinc-400 max-w-xl leading-relaxed">
              {t.heroDesc}
            </p>

            {!stravaConfigured && (
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200 max-w-xl">
                {t.oauthMissingPrefix}
                <code>STRAVA_CLIENT_ID</code>
                {t.oauthMissingAnd}
                <code>STRAVA_CLIENT_SECRET</code>
                {t.oauthMissingSuffix}
                <code>server/.env</code>.
              </div>
            )}

            <div className="space-y-3 pt-2">
              <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 sm:gap-4">
                {user ? (
                  <Link
                    to="/dashboard"
                    className="inline-flex items-center justify-center gap-2.5 px-6 sm:px-7 py-3.5 sm:py-4 rounded-full bg-[#FC4C02] hover:bg-[#e54502] text-white font-semibold text-sm sm:text-base shadow-xl shadow-[#FC4C02]/25 transition-all"
                  >
                    {t.ctaDashboard}
                    <ArrowRight className="w-5 h-5" />
                  </Link>
                ) : (
                  <a
                    href={connectUrl}
                    className="inline-flex items-center justify-center gap-2.5 px-6 sm:px-7 py-3.5 sm:py-4 rounded-full bg-[#FC4C02] hover:bg-[#e54502] text-white font-semibold text-sm sm:text-base shadow-xl shadow-[#FC4C02]/25 transition-all"
                  >
                    {t.ctaConnect}
                    <ArrowRight className="w-5 h-5" />
                  </a>
                )}
                <a
                  href="#how-it-works"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 sm:py-4 rounded-full border border-zinc-800 hover:border-zinc-700 bg-[#141414] text-zinc-200 font-medium text-sm sm:text-base transition-colors"
                >
                  {t.ctaHow}
                </a>
              </div>

              {!user && (
                <label className="inline-flex items-start sm:items-center gap-2.5 text-xs sm:text-sm text-zinc-400 cursor-pointer select-none pt-1">
                  <input
                    type="checkbox"
                    checked={includePrivate}
                    onChange={(e) => setIncludePrivate(e.target.checked)}
                    className="mt-0.5 sm:mt-0 rounded border-zinc-700 bg-[#141414] text-[#FC4C02] focus:ring-[#FC4C02]"
                  />
                  <span>
                    {t.privateLabel}
                    <code>activity:read_all</code>
                    {t.privateLabelEnd}
                  </span>
                </label>
              )}
            </div>
          </div>

          {/* Hero Visual: Sample Wrapped Card Preview */}
          <div className="lg:col-span-5 w-full max-w-md mx-auto lg:max-w-none">
            <div className="relative rounded-3xl border border-zinc-800 bg-gradient-to-br from-[#1D1D1D] via-[#141414] to-[#090909] p-5 sm:p-8 shadow-2xl">
              <div className="flex items-center justify-between mb-5 sm:mb-6 gap-2">
                <span className="text-[11px] uppercase tracking-[0.18em] text-zinc-400 font-semibold">
                  {t.sampleLabel}
                </span>
                <span className="px-2.5 py-1 rounded-full bg-[#FC4C02]/15 text-[#FC4C02] text-xs font-semibold whitespace-nowrap">
                  {t.sampleBadge}
                </span>
              </div>

              <div className="rounded-2xl bg-gradient-to-br from-[#FC4C02] via-[#d93800] to-[#7c1d00] p-5 sm:p-6 text-white space-y-5 shadow-lg">
                <div>
                  <p className="text-[11px] sm:text-xs uppercase tracking-[0.18em] text-white/80 font-medium">
                    {t.sampleTitle}
                  </p>
                  <p className="font-display text-3xl sm:text-5xl font-bold mt-1 tabular-nums">
                    1,245.8 KM
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-2 sm:gap-3 pt-4 border-t border-white/20">
                  <div className="min-w-0">
                    <p className="text-[10px] sm:text-[11px] text-white/75 uppercase truncate">
                      {t.sampleActivities}
                    </p>
                    <p className="font-display text-base sm:text-xl font-bold tabular-nums">148</p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] sm:text-[11px] text-white/75 uppercase truncate">
                      {t.sampleElevation}
                    </p>
                    <p className="font-display text-base sm:text-xl font-bold tabular-nums">
                      14,320 m
                    </p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] sm:text-[11px] text-white/75 uppercase truncate">
                      {t.sampleActiveDays}
                    </p>
                    <p className="font-display text-base sm:text-xl font-bold tabular-nums">132</p>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400">
                <span>{t.sampleFooterLeft}</span>
                <span>{t.sampleFooterRight}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-12 sm:py-20 border-t border-zinc-900 bg-[#0c0c0c]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="max-w-2xl mb-10 sm:mb-12">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#FC4C02] mb-2">
              {t.featuresEyebrow}
            </p>
            <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-tight">
              {t.featuresTitle}
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {t.features.map((item, idx) => {
              const Icon = FEATURE_ICONS[idx % FEATURE_ICONS.length];
              return (
                <div
                  key={item.title}
                  className="rounded-2xl border border-zinc-800/80 bg-[#141414] p-6 hover:border-zinc-700 transition-colors"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#FC4C02]/15 text-[#FC4C02] flex items-center justify-center mb-4">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-display text-lg font-bold mb-2">{item.title}</h3>
                  <p className="text-sm text-zinc-400 leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-12 sm:py-20 border-t border-zinc-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="max-w-2xl mb-10 sm:mb-12">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#FC4C02] mb-2">
              {t.howEyebrow}
            </p>
            <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-tight">
              {t.howTitle}
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
            {t.steps.map((item, idx) => (
              <div key={item.title} className="rounded-2xl border border-zinc-800/80 bg-[#141414] p-6">
                <span className="font-display text-3xl font-bold text-[#FC4C02]">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <h3 className="font-display text-lg font-bold mt-3 mb-2">{item.title}</h3>
                <p className="text-sm text-zinc-400">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Privacy & Security */}
      <section className="py-14 sm:py-16 border-t border-zinc-900 bg-[#0c0c0c]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="rounded-3xl border border-zinc-800 bg-[#141414] p-6 sm:p-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 sm:gap-8">
            <div className="space-y-3 max-w-2xl">
              <div className="inline-flex items-center gap-2 text-emerald-400 text-sm font-semibold">
                <ShieldCheck className="w-5 h-5 shrink-0" />
                <span>{t.privacyBadge}</span>
              </div>
              <h3 className="font-display text-xl sm:text-2xl font-bold">{t.privacyTitle}</h3>
              <p className="text-sm text-zinc-400 leading-relaxed">{t.privacyDesc}</p>
            </div>
            <div className="flex items-center gap-2.5 text-xs text-zinc-400 shrink-0">
              <Lock className="w-4 h-4 text-zinc-300 shrink-0" />
              <span>{t.privacyTag}</span>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-zinc-900 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left text-sm text-zinc-500">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <span className="font-display font-bold text-white">STRAVA RECAP</span>
            <span>•</span>
            <span>{t.footerTagline}</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link to="/privacy" className="text-zinc-400 hover:text-white underline underline-offset-4">
              Privacy Policy
            </Link>
            <span>•</span>
            <p>{t.footerPowered}</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
