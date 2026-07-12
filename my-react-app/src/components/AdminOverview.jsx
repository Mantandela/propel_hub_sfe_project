import { Building2, ShieldAlert, CalendarClock, MessageSquare } from 'lucide-react';

function StatCard({ icon: Icon, iconBg, iconColor, label, value, sublabel }) {
  return (
    <div className="bg-white border border-slate-100 rounded-2xl p-4 shadow-sm flex items-center gap-3">
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${iconBg}`}>
        <Icon className={`w-5 h-5 ${iconColor}`} />
      </div>
      <div className="min-w-0">
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider truncate">{label}</p>
        <p className="text-base font-bold text-slate-900 truncate">{value}</p>
        {sublabel && <p className="text-[10px] text-slate-400 truncate">{sublabel}</p>}
      </div>
    </div>
  );
}

/**
 * Top stat-card row for the Administration Panel. Derives its numbers from
 * the listings/tours already loaded by useAdminListings/useAdminTours in
 * AdminDashboard, plus a platform-wide conversation count passed in from
 * there, so this component doesn't run its own queries.
 */
function AdminOverview({ listings, tours, conversationCount }) {
  const totalListings = listings.length;
  const pendingApprovals = listings.filter((l) => l.approval_status === 'pending').length;
  const bookedTours = tours.filter((t) => t.status === 'pending' || t.status === 'confirmed').length;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      <StatCard
        icon={Building2}
        iconBg="bg-violet-50"
        iconColor="text-violet-600"
        label="All Registered Properties"
        value={`${totalListings} Listing${totalListings === 1 ? '' : 's'}`}
        sublabel={`${pendingApprovals} pending approval`}
      />
      <StatCard
        icon={ShieldAlert}
        iconBg="bg-amber-50"
        iconColor="text-amber-600"
        label="Pending Verification"
        value={pendingApprovals}
        sublabel="Requires manual vetting"
      />
      <StatCard
        icon={CalendarClock}
        iconBg="bg-emerald-50"
        iconColor="text-emerald-600"
        label="Booked House Tours"
        value={bookedTours}
        sublabel="Pending or confirmed"
      />
      <StatCard
        icon={MessageSquare}
        iconBg="bg-indigo-50"
        iconColor="text-indigo-600"
        label="Secure Discussions"
        value={conversationCount}
        sublabel="Active conversations"
      />
    </div>
  );
}

export default AdminOverview;
