import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './hooks/useAuth.jsx';
import { LanguageProvider } from './hooks/useLanguage.jsx';
import { ToastProvider } from './components/Toast.jsx';
import { LandingPage } from './pages/LandingPage.jsx';
import { AuthCallbackPage } from './pages/AuthCallbackPage.jsx';
import { DashboardPage } from './pages/DashboardPage.jsx';

const AnalyticsPage = lazy(() =>
  import('./pages/AnalyticsPage.jsx').then((m) => ({ default: m.AnalyticsPage }))
);
const PersonalRecordsPage = lazy(() =>
  import('./pages/PersonalRecordsPage.jsx').then((m) => ({ default: m.PersonalRecordsPage }))
);
const WrappedPage = lazy(() =>
  import('./pages/WrappedPage.jsx').then((m) => ({ default: m.WrappedPage }))
);
const PhotoWrappedPage = lazy(() =>
  import('./features/photo-wrapped/PhotoWrappedPage.jsx').then((m) => ({
    default: m.PhotoWrappedPage,
  }))
);
const MapsReportPage = lazy(() =>
  import('./features/maps-report/MapsReportPage.jsx').then((m) => ({
    default: m.MapsReportPage,
  }))
);
const PrivacyPolicyPage = lazy(() =>
  import('./pages/PrivacyPolicyPage.jsx').then((m) => ({
    default: m.PrivacyPolicyPage,
  }))
);

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen bg-[#090909] text-white flex items-center justify-center">
        <div className="w-10 h-10 rounded-full border-4 border-zinc-800 border-t-[#FC4C02] animate-spin" />
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/" replace />;
  }
  return children;
}

function PageFallback() {
  return (
    <div className="min-h-screen bg-[#090909] text-white flex items-center justify-center">
      <div className="w-10 h-10 rounded-full border-4 border-zinc-800 border-t-[#FC4C02] animate-spin" />
    </div>
  );
}

export function App() {
  return (
    <LanguageProvider>
      <ToastProvider>
        <AuthProvider>
        <BrowserRouter>
          <Suspense fallback={<PageFallback />}>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/privacy" element={<PrivacyPolicyPage />} />
              <Route path="/auth/callback" element={<AuthCallbackPage />} />
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <DashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/analytics"
                element={
                  <ProtectedRoute>
                    <AnalyticsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/records"
                element={
                  <ProtectedRoute>
                    <PersonalRecordsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/wrapped/:year"
                element={
                  <ProtectedRoute>
                    <WrappedPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/photo-wrapped"
                element={
                  <ProtectedRoute>
                    <PhotoWrappedPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/maps-report"
                element={
                  <ProtectedRoute>
                    <MapsReportPage />
                  </ProtectedRoute>
                }
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
    </LanguageProvider>
  );
}

export default App;
