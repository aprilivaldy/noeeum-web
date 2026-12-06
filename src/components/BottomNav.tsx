import { Link, useLocation } from 'react-router-dom';
import { MAIN_NAV_ITEMS } from './AppShell';

export function BottomNav() {
  const { pathname } = useLocation();

  return (
    <nav
      aria-label="Navigasi seluler"
      className="md:hidden fixed bottom-0 left-0 right-0 bg-card/95 backdrop-blur-md border-t border-border z-50"
    >
      <div className="max-w-lg mx-auto h-16 flex items-center justify-around px-2">
        {MAIN_NAV_ITEMS.map(({ mobileLabel, path, icon: Icon }) => {
          const isActive = pathname === path;
          return (
            <Link
              key={path}
              to={path}
              aria-current={isActive ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-1 min-w-[3.5rem] py-1 rounded-xl transition-all duration-200 active:scale-95 ${
                isActive
                  ? 'text-accent font-semibold'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <Icon
                className={`w-5 h-5 transition-transform duration-200 ${
                  isActive ? '-translate-y-0.5 scale-110' : ''
                }`}
              />
              <span className="text-[11px] font-medium leading-none">
                {mobileLabel}
              </span>
              <span
                className={`h-1 rounded-full bg-primary transition-all duration-200 ${
                  isActive ? 'w-4 opacity-100' : 'w-0 opacity-0'
                }`}
              />
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
