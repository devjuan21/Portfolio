import { useState } from 'react';
import { ArrowLeft, Lock, Moon, Sun } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

export function AdminLogin({ theme, onToggleTheme, onBackToPortfolio }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!supabase || !isSupabaseConfigured) {
      setError('Supabase environment variables are not configured.');
      return;
    }

    setError('');
    setLoading(true);
    try {
      const { error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (authError) {
        setError(authError.message || 'Invalid credentials.');
      }
    } catch {
      setError('Unable to reach authentication service.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-auth-shell">
      <div className="admin-auth-card">
        <div className="admin-brand-row">
          <div className="admin-brand">
            <span className="admin-brand-dot" aria-hidden="true" />
            <span>JUAN.</span>
          </div>
          <button
            type="button"
            className="admin-btn admin-btn--sm"
            onClick={onToggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
          >
            {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
          </button>
        </div>

        <div>
          <p className="admin-eyebrow">Private Analytics</p>
          <h1 className="admin-auth-title">Admin Sign In</h1>
          <p className="admin-auth-sub">
            Restricted to the portfolio owner. Public registration is disabled.
          </p>
        </div>

        {error ? (
          <div className="admin-alert admin-alert--error" role="alert">
            {error}
          </div>
        ) : null}

        <form className="admin-form" onSubmit={handleSubmit}>
          <label className="admin-field">
            <span className="admin-label">Admin Email</span>
            <input
              type="email"
              className="admin-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="owner@example.com"
              autoComplete="email"
              required
            />
          </label>

          <label className="admin-field">
            <span className="admin-label">Password</span>
            <input
              type="password"
              className="admin-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
              autoComplete="current-password"
              required
            />
          </label>

          <button
            type="submit"
            className="admin-btn admin-btn--primary"
            disabled={loading}
          >
            <Lock size={14} aria-hidden="true" />
            <span>{loading ? 'Verifying...' : 'Sign In to Dashboard'}</span>
          </button>
        </form>

        <div>
          <button
            type="button"
            className="admin-link-btn"
            onClick={onBackToPortfolio}
          >
            <ArrowLeft size={13} aria-hidden="true" />
            <span>Back to Portfolio</span>
          </button>
        </div>
      </div>
    </div>
  );
}
