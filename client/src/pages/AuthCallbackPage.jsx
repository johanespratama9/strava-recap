import { Link, useSearchParams } from 'react-router-dom';
import { AlertTriangle, ArrowLeft } from 'lucide-react';

const ERROR_MESSAGES = {
  access_denied: 'You declined Strava authorization. No data was imported.',
  invalid_state: 'Security state verification failed or expired. Please try connecting again.',
  token_exchange_failed: 'Could not complete token exchange with Strava. Please try again.',
  missing_athlete: 'Strava did not return athlete profile information.',
  oauth_failed: 'Strava OAuth authorization failed.',
};

export function AuthCallbackPage() {
  const [searchParams] = useSearchParams();
  const error = searchParams.get('error') || 'oauth_failed';
  const message = ERROR_MESSAGES[error] || 'Authentication could not be completed.';

  return (
    <div className="min-h-screen bg-[#090909] text-white flex items-center justify-center p-4">
      <div className="max-w-md w-full rounded-2xl border border-zinc-800 bg-[#141414] p-8 text-center space-y-5">
        <div className="w-12 h-12 rounded-full bg-red-500/15 text-red-400 flex items-center justify-center mx-auto">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <h1 className="font-display text-2xl font-bold">Connection Cancelled</h1>
        <p className="text-sm text-zinc-400 leading-relaxed">{message}</p>
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#FC4C02] hover:bg-[#e54502] text-sm font-semibold transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Home
        </Link>
      </div>
    </div>
  );
}
