import {
  BarChart3,
  BookOpen,
  LayoutDashboard,
  LogOut,
  Settings,
  X,
} from 'lucide-react';
import type { AppView } from '../types';

interface SidebarProps {
  bakeryName: string;
  userName: string | null;
  userEmail: string | null;
  activeView: AppView;
  onSelectView: (view: AppView) => void;
  onSignOut: () => Promise<void>;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: { id: AppView; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'ledger', label: 'Ledger', icon: BookOpen },
  { id: 'reports', label: 'Reports', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function Sidebar({
  bakeryName,
  userName,
  userEmail,
  activeView,
  onSelectView,
  onSignOut,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const handleNav = (id: AppView) => {
    onSelectView(id);
    onCloseMobile();
  };

  const navContent = (
    <div className="flex flex-col h-full bg-[#2D1B36] text-white">
      <div className="h-16 px-6 flex items-center justify-between border-b border-white/10">
        <button
          type="button"
          onClick={() => handleNav('overview')}
          className="font-display text-lg font-medium text-[#FDE68A] truncate text-left whitespace-nowrap cursor-pointer"
        >
          {bakeryName}
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden p-1.5 rounded-md text-white/75 hover:bg-white/10 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-5 space-y-1.5" aria-label="Main navigation">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const isActive = activeView === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => handleNav(id)}
              aria-current={isActive ? 'page' : undefined}
              className={`w-full min-h-[42px] px-3.5 py-2 flex items-center gap-3 rounded-xl text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isActive
                  ? 'bg-[#E11D48] text-white shadow-sm'
                  : 'text-[#E9DDF0] hover:text-white hover:bg-white/10'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" strokeWidth={1.85} />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-white/10">
        <div className="px-2 mb-3">
          <div className="text-sm font-medium text-white truncate">
            {userName || 'Bakery Owner'}
          </div>
          {userEmail && (
            <div className="text-xs text-[#C7B3D1] truncate mt-0.5">{userEmail}</div>
          )}
        </div>
        <button
          type="button"
          onClick={() => void onSignOut()}
          className="w-full min-h-[40px] px-3.5 py-2 flex items-center gap-2.5 rounded-xl text-sm text-[#E9DDF0] hover:text-white hover:bg-white/10 transition-colors whitespace-nowrap cursor-pointer"
        >
          <LogOut className="w-4 h-4 shrink-0" strokeWidth={1.75} />
          <span>Sign out</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block lg:w-60 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen">
        {navContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#2D1B36]/60"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 max-w-[80vw] h-full animate-surface-enter">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
