import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { BrandLogo } from './BrandLogo';
import { useAuth } from '../contexts/AuthContext';

export function ProtectedRoute() {
  const { user, profile, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-4 text-center animate-fade-in">
          <BrandLogo variant="icon" animated className="w-16 h-16" />
          <div className="flex items-center gap-1.5 h-6" aria-hidden="true">
            {[0, 120, 240, 120, 0].map((delay, idx) => (
              <span
                key={idx}
                className="w-1.5 h-5 rounded-full bg-primary animate-wave-bar"
                style={{ animationDelay: `${delay}ms` }}
              />
            ))}
          </div>
          <p className="text-sm font-medium text-muted-foreground">
            Memuat sesi...
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace state={{ from: location }} />;
  }

  if (profile && profile.onboarding_completed === false) {
    return <Navigate to="/onboarding" replace />;
  }

  return <Outlet />;
}
