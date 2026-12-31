import { useEffect, useState } from 'react';
import { ArrowLeft, LogOut, ShieldAlert } from 'lucide-react';
import {
  supabase,
  isAdminUser,
  isSupabaseConfigured,
  ADMIN_EMAIL,
} from '../lib/supabase';
import { AdminLogin } from './AdminLogin';
import { AdminDashboard } from './AdminDashboard';
import './admin.css';

export default function AdminApp({ onBackToPortfolio }) {
  const [theme, setTheme] = useState(() => {
    try {
      return window.localStorage.getItem('jp_admin_theme') || 'dark';
    } catch {
      return 'dark';
    }
  });
  const [session, setSession] = useState(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    try {
      window.localStorage.setItem('jp_admin_theme', theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    if (!supabase || !isSupabaseConfigured) {
      setChecking(false);
      return undefined;
    }

    let mounted = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSession(data?.session || null);
      setChecking(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, nextSession) => {
        if (!mounted) return;
        setSession(nextSession || null);
        setChecking(false);
      },
    );

    return () => {
      mounted = false;
      listener?.subscription?.unsubscribe();
    };
  }, []);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleLogout = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setSession(null);
  };

  const user = session?.user || null;
  const authorized = isAdminUser(user);

  return (
    <div className="admin-root" data-admin-theme={theme}>
      {checking ? (
        <div className="admin-auth-shell">
          <div className="admin-auth-card" style={{ textAlign: 'center' }}>
            <p className="admin-eyebrow">Verifying Session</p>
            <p className="admin-auth-sub">Checking admin authorization...</p>
          </div>
        </div>
      ) : !user ? (
        <AdminLogin
          theme={theme}
          onToggleTheme={toggleTheme}
          onBackToPortfolio={onBackToPortfolio}
        />
      ) : !authorized ? (
        <div className="admin-auth-shell">
          <div className="admin-auth-card">
            <div className="admin-brand">
              <ShieldAlert size={18} color="var(--adm-danger)" />
              <span>Access Denied (403)</span>
            </div>
            <p className="admin-auth-sub">
              Signed-in account ({user.email}) is not authorized to view
              portfolio analytics.
              {ADMIN_EMAIL ? '' : ' Configure VITE_ADMIN_EMAIL to enable access.'}
            </p>
            <div style={{ display: 'flex', gap: '0.65rem' }}>
              <button
                type="button"
                className="admin-btn admin-btn--danger"
                onClick={handleLogout}
              >
                <LogOut size={14} />
                <span>Sign Out</span>
              </button>
              <button
                type="button"
                className="admin-btn"
                onClick={onBackToPortfolio}
              >
                <ArrowLeft size={14} />
                <span>Portfolio</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <AdminDashboard
          user={user}
          theme={theme}
          onToggleTheme={toggleTheme}
          onLogout={handleLogout}
          onBackToPortfolio={onBackToPortfolio}
        />
      )}
    </div>
  );
}
