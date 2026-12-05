import { Link, useLocation } from 'react-router-dom';
import { Award, BookOpen, Home, User } from 'lucide-react';

const NAV_ITEMS = [
  { label: 'Latihan', path: '/dashboard', icon: Home },
  { label: 'Topik', path: '/topics', icon: BookOpen },
  { label: 'Bootcamp', path: '/bootcamp', icon: Award },
  { label: 'Profil', path: '/profile', icon: User },
];

export function BottomNav() {
  const { pathname } = useLocation();

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-card border-t border-border z-50">
      <div className="max-w-md mx-auto h-16 flex items-center justify-around px-4">
        {NAV_ITEMS.map(({ label, path, icon: Icon }) => {
          const isActive = pathname === path;
          return (
            <Link
              key={path}
              to={path}
              className={`flex flex-col items-center justify-center gap-1 transition-colors ${
                isActive ? 'text-accent' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-xs font-medium">{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
