import React from 'react';

/**
 * Shared dashboard sidebar shell used by TenantDashboard and (eventually)
 * LandlordDashboard, so the nav shell isn't duplicated between them.
 *
 * navItems: [{ key, label, icon: LucideIconComponent }]
 */
function DashboardSidebar({ navItems, activeTab, setActiveTab, sessionUser, roleLabel }) {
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
          {navItems.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setActiveTab(key)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-xs transition-all ${
                activeTab === key ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30' : 'hover:bg-slate-800/50 hover:text-white'
              }`}
            >
              <Icon className={`w-4 h-4 ${activeTab === key ? 'text-white' : 'text-slate-400'}`} />
              {label}
            </button>
          ))}
        </nav>
      </div>

      <div className="border-t border-slate-800 pt-4 flex items-center justify-between px-2">
        <div className="flex items-center gap-2.5 max-w-55 overflow-hidden">
          <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-xs font-bold text-white shrink-0">
            {sessionUser?.email?.[0]?.toUpperCase() || 'U'}
          </div>
          <div className="truncate">
            <h4 className="text-xs font-bold text-white leading-tight truncate">
              {sessionUser?.email?.split('@')[0] || 'User Account'}
            </h4>
            <p className="text-[10px] text-slate-500 truncate">{sessionUser?.email || roleLabel}</p>
          </div>
        </div>
      </div>
    </aside>
  );
}

export default DashboardSidebar;