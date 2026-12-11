import { Link, NavLink, useNavigate } from 'react-router-dom';
import { BarChart3, Camera, Flame, LayoutDashboard, LogOut, MapPin, Sparkles, Trophy, Unlink } from 'lucide-react';
import { useAuth } from '../hooks/useAuth.jsx';
import { useToast } from '../components/Toast.jsx';
import { AthleteAvatar } from '../components/AthleteAvatar.jsx';

export function AppLayout({ children }) {
  const { user, logout, disconnect } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await logout();
      showToast('Signed out', 'info');
      navigate('/');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDisconnect = async () => {
    if (!window.confirm('Disconnect your Strava account and revoke tokens?')) return;
    try {
      await disconnect();
      showToast('Strava account disconnected', 'success');
      navigate('/');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const navLinkClass = ({ isActive }) =>
    `flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-colors ${
      isActive
        ? 'bg-[#FC4C02]/15 text-[#FC4C02]'
        : 'text-zinc-400 hover:text-white hover:bg-[#1D1D1D]'
    }`;

  const mobileNavLinkClass = ({ isActive }) =>
    `flex flex-col items-center justify-center gap-1 min-h-[52px] px-1 py-1.5 rounded-lg text-[10px] font-medium transition-colors ${
      isActive
        ? 'text-[#FC4C02]'
        : 'text-zinc-400 hover:text-white'
    }`;

  return (
    <div className="min-h-screen bg-[#090909] text-white flex flex-col">
      <header className="sticky top-0 z-40 border-b border-zinc-800/80 bg-[#090909]/85 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-4">
          <Link to="/dashboard" className="flex items-center gap-2 sm:gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#FC4C02] flex items-center justify-center shrink-0 shadow-lg shadow-[#FC4C02]/20">
              <Flame className="w-4 h-4 text-white" />
            </div>
            <span className="font-display font-bold tracking-tight text-sm sm:text-lg truncate">
              STRAVA <span className="text-[#FC4C02]">RECAP</span>
            </span>
          </Link>

          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-1">
            <NavLink to="/dashboard" className={navLinkClass}>
              <LayoutDashboard className="w-4 h-4" />
              Dashboard
            </NavLink>
            <NavLink to="/analytics" className={navLinkClass}>
              <BarChart3 className="w-4 h-4" />
              Analytics
            </NavLink>
            <NavLink to="/records" className={navLinkClass}>
              <Trophy className="w-4 h-4" />
              Records
            </NavLink>
            <NavLink to="/photo-wrapped" className={navLinkClass}>
              <Camera className="w-4 h-4" />
              Photo Recap
            </NavLink>
            <NavLink to="/maps-report" className={navLinkClass}>
              <MapPin className="w-4 h-4" />
              Maps Report
            </NavLink>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            <Link
              to="/wrapped/2026"
              className="inline-flex items-center justify-center gap-1.5 px-3 sm:px-3.5 min-h-[40px] sm:min-h-[38px] rounded-full bg-[#FC4C02] hover:bg-[#e54502] text-white text-xs sm:text-sm font-semibold transition-all shadow-lg shadow-[#FC4C02]/25 whitespace-nowrap"
            >
              <Sparkles className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Play Recap</span>
              <span className="sm:hidden">Recap</span>
            </Link>

            {user && (
              <AthleteAvatar
                src={user.profilePicture}
                name={user.name}
                className="w-8 h-8 border border-zinc-700 hidden sm:flex"
                fallbackClassName="bg-[#1D1D1D] text-[#FC4C02] text-xs"
              />
            )}

            <button
              type="button"
              onClick={handleDisconnect}
              title="Disconnect Strava"
              aria-label="Disconnect Strava"
              className="min-w-[44px] min-h-[44px] sm:min-w-[36px] sm:min-h-[36px] flex items-center justify-center rounded-lg text-zinc-400 hover:text-red-400 hover:bg-[#1D1D1D] transition-colors"
            >
              <Unlink className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleLogout}
              title="Sign Out"
              aria-label="Sign Out"
              className="min-w-[44px] min-h-[44px] sm:min-w-[36px] sm:min-h-[36px] flex items-center justify-center rounded-lg text-zinc-400 hover:text-white hover:bg-[#1D1D1D] transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-5 sm:py-8 pb-24 md:pb-8">
        {children}
      </main>

      <footer className="hidden md:block border-t border-zinc-800/60 py-4 text-xs text-zinc-500">
        <div className="max-w-7xl mx-auto px-6 flex items-center justify-between">
          <span>Powered by Strava</span>
          <NavLink to="/privacy" className="hover:text-zinc-300 transition-colors">
            Privacy Policy
          </NavLink>
        </div>
      </footer>

      {/* Fixed Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-zinc-800/80 bg-[#090909]/95 backdrop-blur-xl pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-5 px-1">
          <NavLink to="/dashboard" className={mobileNavLinkClass}>
            <LayoutDashboard className="w-5 h-5" aria-hidden="true" />
            <span>Home</span>
          </NavLink>
          <NavLink to="/analytics" className={mobileNavLinkClass}>
            <BarChart3 className="w-5 h-5" aria-hidden="true" />
            <span>Analytics</span>
          </NavLink>
          <NavLink to="/records" className={mobileNavLinkClass}>
            <Trophy className="w-5 h-5" aria-hidden="true" />
            <span>Records</span>
          </NavLink>
          <NavLink to="/photo-wrapped" className={mobileNavLinkClass}>
            <Camera className="w-5 h-5" aria-hidden="true" />
            <span>Photo</span>
          </NavLink>
          <NavLink to="/maps-report" className={mobileNavLinkClass}>
            <MapPin className="w-5 h-5" aria-hidden="true" />
            <span>Maps</span>
          </NavLink>
        </div>
      </nav>
    </div>
  );
}
