import { useState } from 'react';
import { LogOut, ChevronUp } from 'lucide-react';
import { supabase } from '../utils/supabaseClient';

/**
 * Shared dashboard sidebar shell used by TenantDashboard and LandlordDashboard,
 * so the nav shell isn't duplicated between them.
 *
 * navItems: [{ key, label, icon: LucideIconComponent, badge? }]
 * activeAccent: tailwind bg class for the active nav item + its glow shadow,
 * lets each dashboard keep its own accent color without duplicating the shell.
 */
function DashboardSidebar({ navItems, activeTab, setActiveTab, sessionUser, userName, roleLabel, activeAccent = 'bg-blue-600 shadow-blue-600/30' }) {
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const displayName = userName || sessionUser?.email?.split('@')[0] || 'User Account';

  const handleSignOut = () => {
    supabase.auth.signOut();
  };

  return (
    <aside className="w-64 bg-[#0b1329] flex flex-col justify-between text-slate-400 p-4 shrink-0">
      <div>
        <div className="flex items-center gap-3 px-2 py-4 mb-6">
          <div className="bg-white p-1.5 rounded-xl shadow-md w-22 h-20 flex items-center justify-center overflow-hidden">
            <img src="/logo.png" alt="Propel Hub Logo" className="w-full h-full object-contain object-left" />
          </div>
          <div>
            <p className="text-[10px] text-blue-200 tracking-widest uppercase font-semibold">Apartment Finder</p>
          </div>
        </div>

        <nav className="space-y-1">
          {navItems.map(({ key, label, icon: Icon, badge }) => (
            <button
              key={key}
              onClick={() => setActiveTab(key)}
              className={`w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl font-medium text-xs transition-all ${
                activeTab === key ? `${activeAccent} text-white shadow-lg` : 'hover:bg-slate-800/50 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon className={`w-4 h-4 ${activeTab === key ? 'text-white' : 'text-slate-400'}`} />
                {label}
              </span>
              {badge > 0 && (
                <span className="bg-red-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full min-w-4 text-center">
                  {badge}
                </span>
              )}
            </button>
          ))}
        </nav>
      </div>

      <div className="border-t border-slate-800 pt-4 px-2 relative">
        {profileMenuOpen && (
          <div className="absolute bottom-full left-2 right-2 mb-2 bg-slate-800 border border-slate-700 rounded-xl shadow-lg p-3 space-y-2">
            <div className="px-1">
              <p className="text-xs font-bold text-white truncate">{displayName}</p>
              <p className="text-[10px] text-slate-400 truncate">{sessionUser?.email}</p>
            </div>
            <button
              onClick={handleSignOut}
              className="w-full flex items-center gap-2 text-xs font-semibold text-red-400 hover:text-red-300 hover:bg-slate-700/60 rounded-lg px-2 py-2 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" /> Sign Out
            </button>
          </div>
        )}

        <button
          onClick={() => setProfileMenuOpen((open) => !open)}
          className="w-full flex items-center justify-between gap-2 hover:bg-slate-800/50 rounded-xl p-1.5 transition-colors"
        >
          <span className="flex items-center gap-2.5 overflow-hidden">
            <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-xs font-bold text-white shrink-0">
              {displayName?.[0]?.toUpperCase() || 'U'}
            </div>
            <span className="truncate text-left">
              <h4 className="text-xs font-bold text-white leading-tight truncate">{displayName}</h4>
              <p className="text-[10px] text-slate-500 truncate">{roleLabel}</p>
            </span>
          </span>
          <ChevronUp className={`w-3.5 h-3.5 text-slate-500 shrink-0 transition-transform ${profileMenuOpen ? '' : 'rotate-180'}`} />
        </button>
      </div>
    </aside>
  );
}

export default DashboardSidebar;