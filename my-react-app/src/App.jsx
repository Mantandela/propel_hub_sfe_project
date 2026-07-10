import { useState, useEffect } from 'react';
import { supabase } from './utils/supabaseClient';
import AuthPage from './pages/Auth.jsx';
import TenantDashboard from './pages/TenantDashboard.jsx';
// Wire this in once LandlordDashboard.jsx and its child components
// (LandlordOverview, ManageProperties, UploadProperty, LandlordChats)
// are actually built:
// import LandlordDashboard from './pages/LandlordDashboard.jsx';

function App() {
  const [session, setSession] = useState(null);
  const [role, setRole] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadSessionAndRole = async (currentSession) => {
      setSession(currentSession);

      if (currentSession?.user) {
        const { data: profile, error } = await supabase
          .from('users')
          .select('role')
          .eq('user_id', currentSession.user.id)
          .single();

        if (error) {
          console.warn('Could not load user role, defaulting to tenant:', error.message);
        }
        setRole(profile?.role || 'tenant');
      } else {
        setRole(null);
      }

      setLoading(false);
    };

    // 1. Check for an active session right when the app loads
    supabase.auth.getSession().then(({ data: { session } }) => {
      loadSessionAndRole(session);
    });

    // 2. Listen for auth state changes (login, logout, token refresh).
    //    This is what actually redirects the user after Auth.jsx calls
    //    loginUser() — no manual navigate() needed.
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      loadSessionAndRole(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center text-xs font-semibold text-slate-400">
        Loading Propel Hub Workspace...
      </div>
    );
  }

  if (!session) {
    return <AuthPage />;
  }

  if (role === 'landlord' || role === 'owner') {
    // Swap this placeholder for <LandlordDashboard sessionUser={session.user} />
    // once that page and its child components are built.
    return (
      <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center text-xs font-semibold text-slate-400">
        Landlord dashboard coming soon.
      </div>
    );
  }

  return <TenantDashboard sessionUser={session.user} />;
}

export default App;