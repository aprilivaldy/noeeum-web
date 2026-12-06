import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Award,
  BookOpen,
  Home,
  Mic,
  TrendingUp,
  User,
} from 'lucide-react';
import { BottomNav } from './BottomNav';
import { BrandLogo } from './BrandLogo';

export const MAIN_NAV_ITEMS = [
  { label: 'Dashboard', mobileLabel: 'Beranda', path: '/dashboard', icon: Home },
  { label: 'Topik', mobileLabel: 'Topik', path: '/topics', icon: BookOpen },
  { label: 'Bootcamp', mobileLabel: 'Bootcamp', path: '/bootcamp', icon: Award },
  { label: 'Progress', mobileLabel: 'Progress', path: '/progress', icon: TrendingUp },
  { label: 'Profil', mobileLabel: 'Profil', path: '/profile', icon: User },
] as const;

interface AppShellProps {
  children: ReactNode;
  hideBottomNav?: boolean;
}

export function AppShell({ children, hideBottomNav = false }: AppShellProps) {
  const { pathname } = useLocation();

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="sticky top-0 z-40 bg-card/90 backdrop-blur-md border-b border-border">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link
            to="/dashboard"
            className="flex items-center hover:opacity-95 transition-opacity shrink-0"
          >
            <BrandLogo variant="nav" className="h-9 sm:h-10 w-auto" />
          </Link>

          <nav
            aria-label="Navigasi utama"
            className="hidden md:flex items-center gap-1"
          >
            {MAIN_NAV_ITEMS.map(({ label, path, icon: Icon }) => {
              const isActive = pathname === path;
              return (
                <Link
                  key={path}
                  to={path}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-full text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-primary-pale text-accent font-semibold'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{label}</span>
                </Link>
              );
            })}
          </nav>

          <Link
            to="/practice"
            className="btn-press inline-flex items-center gap-2 h-10 px-4 sm:px-5 rounded-full bg-primary text-primary-foreground text-sm font-semibold shadow-sm hover:bg-primary-light hover:shadow-soft shrink-0"
          >
            <Mic className="w-4 h-4" />
            <span>Mulai Latihan</span>
          </Link>
        </div>
      </header>

      <div
        key={pathname}
        className={`flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 animate-fade-in ${
          hideBottomNav ? 'pb-12' : 'pb-24 md:pb-12'
        }`}
      >
        {children}
      </div>

      {!hideBottomNav && <BottomNav />}
    </div>
  );
}
