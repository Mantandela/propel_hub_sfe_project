import { useState, useEffect } from 'react';
import { supabase } from './utils/supabaseClient';
import AuthPage from './pages/Auth.jsx';
import TenantDashboard from './pages/TenantDashboard.jsx';
import LandlordDashboard from './pages/LandlordDashboard.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';

function App() {
  const [session, setSession] = useState(null);
  const [role, setRole] = useState(null);
  const [userName, setUserName] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadSessionAndRole = async (currentSession) => {
      setSession(currentSession);

      if (currentSession?.user) {
        const { data: profile, error } = await supabase
          .from('users')
          .select('role, user_name')
          .eq('user_id', currentSession.user.id)
          .single();

        if (error) {
          console.warn('Could not load user role, defaulting to tenant:', error.message);
        }
        setRole(profile?.role || 'tenant');
        setUserName(profile?.user_name || null);
      } else {
        setRole(null);
        setUserName(null);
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

  if (role === 'admin') {
    return <AdminDashboard sessionUser={session.user} userName={userName} />;
  }

  if (role === 'landlord' || role === 'owner') {
    return <LandlordDashboard sessionUser={session.user} userName={userName} />;
  }

  return <TenantDashboard sessionUser={session.user} userName={userName} />;
}

export default App;