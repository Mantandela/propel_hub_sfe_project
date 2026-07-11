import { Building2, Clock, Coins, CalendarClock } from 'lucide-react';

function StatCard({ icon: Icon, iconBg, iconColor, label, value }) {
  return (
    <div className="bg-white border border-slate-100 rounded-2xl p-4 shadow-sm flex items-center gap-3">
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${iconBg}`}>
        <Icon className={`w-5 h-5 ${iconColor}`} />
      </div>
      <div className="min-w-0">
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider truncate">{label}</p>
        <p className="text-base font-bold text-slate-900 truncate">{value}</p>
      </div>
    </div>
  );
}

/**
 * Top stat-card row for the Landlord Workspace. Derives its numbers from the
 * listings and tours already loaded by useLandlordListings / useTours in
 * LandlordDashboard, so it doesn't run its own queries.
 */
function LandlordOverview({ listings, tours = [] }) {
  const totalHouses = listings.length;
  const pendingApprovals = listings.filter((l) => l.approval_status === 'pending').length;
  const monthlyYield = listings
    .filter((l) => l.status === 'rented')
    .reduce((sum, l) => sum + Number(l.rent_amount || 0), 0);
  const pendingTours = tours.filter((t) => t.status === 'pending').length;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      <StatCard
        icon={Building2}
        iconBg="bg-violet-50"
        iconColor="text-violet-600"
        label="My Total Houses"
        value={`${totalHouses} Listing${totalHouses === 1 ? '' : 's'}`}
      />
      <StatCard
        icon={Clock}
        iconBg="bg-amber-50"
        iconColor="text-amber-600"
        label="Pending Approvals"
        value={`${pendingApprovals} Propert${pendingApprovals === 1 ? 'y' : 'ies'}`}
      />
      <StatCard
        icon={Coins}
        iconBg="bg-emerald-50"
        iconColor="text-emerald-600"
        label="Monthly Yield (Rent)"
        value={`Ksh ${monthlyYield.toLocaleString()}`}
      />
      <StatCard
        icon={CalendarClock}
        iconBg="bg-indigo-50"
        iconColor="text-indigo-600"
        label="Tour Schedules"
        value={`${pendingTours} Inquir${pendingTours === 1 ? 'y' : 'ies'}`}
      />
    </div>
  );
}

export default LandlordOverview;
