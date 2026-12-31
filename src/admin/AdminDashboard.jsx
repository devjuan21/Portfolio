import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  Clock,
  FileText,
  Globe,
  Laptop,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  RefreshCw,
  Settings,
  ShieldCheck,
  Sun,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { WorldVisitorMap } from './WorldVisitorMap';

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'visitors', label: 'Visitors', icon: Users },
  { id: 'devices', label: 'Devices', icon: Laptop },
  { id: 'locations', label: 'Locations', icon: Globe },
  { id: 'pages', label: 'Pages', icon: FileText },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const DATE_RANGES = [
  { id: 'today', label: 'Today' },
  { id: '7d', label: '7D' },
  { id: '30d', label: '30D' },
  { id: '90d', label: '90D' },
  { id: 'all', label: 'All' },
];

const LIVE_TIMEOUT_MS = 5 * 60 * 1000; // 5-minute active session window

function getRangeStartIso(rangeId) {
  const now = new Date();
  if (rangeId === 'today') {
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return start.toISOString();
  }
  const daysMap = { '7d': 7, '30d': 30, '90d': 90 };
  const days = daysMap[rangeId];
  if (!days) return null;
  return new Date(now.getTime() - days * 86400000).toISOString();
}

function formatDuration(seconds) {
  const s = Math.max(0, Math.round(seconds || 0));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}m ${rem}s`;
}

function formatDateTime(iso) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

function countBy(items, getKey) {
  const map = new Map();
  items.forEach((item) => {
    const key = getKey(item) || 'Unknown';
    map.set(key, (map.get(key) || 0) + 1);
  });
  return Array.from(map.entries())
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count);
}

function MeterList({ rows, total, emptyText = 'No data in selected range.' }) {
  if (!rows.length) {
    return <p className="admin-panel-sub">{emptyText}</p>;
  }
  const denom = Math.max(1, total || rows[0].count);
  return (
    <div className="admin-meter-list">
      {rows.map((row) => {
        const pct = Math.round((row.count / denom) * 100);
        return (
          <div key={row.label} className="admin-meter-row">
            <div className="admin-meter-meta">
              <span>{row.label}</span>
              <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--adm-muted)' }}>
                {row.count} ({pct}%)
              </span>
            </div>
            <div className="admin-meter-track">
              <div className="admin-meter-fill" style={{ width: `${Math.max(pct, 2)}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function AdminDashboard({
  user,
  theme,
  onToggleTheme,
  onLogout,
  onBackToPortfolio,
}) {
  const [activeTab, setActiveTab] = useState('overview');
  const [range, setRange] = useState('30d');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [sessions, setSessions] = useState([]);
  const [pageViews, setPageViews] = useState([]);
  const [settings, setSettings] = useState({
    retention_days: 90,
    tracking_enabled: true,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Visitor table filters
  const [searchQuery, setSearchQuery] = useState('');
  const [deviceFilter, setDeviceFilter] = useState('ALL');
  const [countryFilter, setCountryFilter] = useState('ALL');
  const [selectedSession, setSelectedSession] = useState(null);
  const [confirmPurgeAll, setConfirmPurgeAll] = useState(false);
  const [busyAction, setBusyAction] = useState(false);

  const loadAnalytics = useCallback(async () => {
    if (!supabase) return;
    setLoading(true);
    setError('');

    try {
      const startIso = getRangeStartIso(range);

      let sessionsQuery = supabase
        .from('analytics_sessions')
        .select('*')
        .order('started_at', { ascending: false })
        .limit(1000);
      if (startIso) sessionsQuery = sessionsQuery.gte('started_at', startIso);

      let viewsQuery = supabase
        .from('analytics_page_views')
        .select('*')
        .order('viewed_at', { ascending: false })
        .limit(2000);
      if (startIso) viewsQuery = viewsQuery.gte('viewed_at', startIso);

      const settingsQuery = supabase
        .from('analytics_settings')
        .select('*')
        .eq('id', 1)
        .maybeSingle();

      const [sessRes, viewsRes, setRes] = await Promise.all([
        sessionsQuery,
        viewsQuery,
        settingsQuery,
      ]);

      if (sessRes.error) throw sessRes.error;
      if (viewsRes.error) throw viewsRes.error;

      setSessions(sessRes.data || []);
      setPageViews(viewsRes.data || []);
      if (setRes.data) {
        setSettings({
          retention_days: setRes.data.retention_days,
          tracking_enabled: setRes.data.tracking_enabled,
        });
      }
    } catch (err) {
      setError(err?.message || 'Failed to load analytics data.');
    } finally {
      setLoading(false);
    }
  }, [range]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  // Periodic live refresh every 30s on Overview
  useEffect(() => {
    if (activeTab !== 'overview') return undefined;
    const id = window.setInterval(loadAnalytics, 30000);
    return () => window.clearInterval(id);
  }, [activeTab, loadAnalytics]);

  const metrics = useMemo(() => {
    const totalVisits = sessions.length;
    const uniqueVisitorIds = new Set(sessions.map((s) => s.visitor_id));
    const uniqueVisitors = uniqueVisitorIds.size;
    const returningVisits = sessions.filter((s) => s.is_returning).length;

    const nowMs = Date.now();
    const activeSessions = sessions.filter((s) => {
      if (s.ended_at) return false;
      const lastMs = new Date(s.last_activity_at).getTime();
      return nowMs - lastMs <= LIVE_TIMEOUT_MS;
    });

    const totalDuration = sessions.reduce(
      (sum, s) => sum + (Number(s.duration_seconds) || 0),
      0,
    );
    const avgDuration = totalVisits ? Math.round(totalDuration / totalVisits) : 0;

    const countrySet = new Set(
      sessions.map((s) => s.country).filter((c) => c && c !== 'Unknown'),
    );

    // Time-series buckets
    const bucketMap = new Map();
    sessions.forEach((s) => {
      const d = new Date(s.started_at);
      const key =
        range === 'today'
          ? `${String(d.getHours()).padStart(2, '0')}:00`
          : d.toISOString().slice(0, 10);
      if (!bucketMap.has(key)) {
        bucketMap.set(key, { key, visits: 0, visitors: new Set() });
      }
      const b = bucketMap.get(key);
      b.visits += 1;
      b.visitors.add(s.visitor_id);
    });
    const series = Array.from(bucketMap.values())
      .sort((a, b) => a.key.localeCompare(b.key))
      .slice(-18)
      .map((b) => ({
        label: range === 'today' ? b.key : b.key.slice(5),
        visits: b.visits,
        unique: b.visitors.size,
      }));

    // Distributions
    const devices = countBy(sessions, (s) => s.device_type);
    const browsers = countBy(sessions, (s) =>
      s.browser_version ? `${s.browser_name} ${s.browser_version}` : s.browser_name,
    );
    const osList = countBy(sessions, (s) =>
      s.os_version ? `${s.os_name} ${s.os_version}` : s.os_name,
    );
    const screens = countBy(sessions, (s) =>
      s.screen_width && s.screen_height
        ? `${s.screen_width}×${s.screen_height}`
        : 'Unknown',
    );
    const models = countBy(
      sessions.filter((s) => s.device_brand || s.device_model),
      (s) => [s.device_brand, s.device_model].filter(Boolean).join(' '),
    );

    // Locations (aggregated per country with visits, unique visitors, cities, recency)
    const countryMap = new Map();
    const recentThresholdMs = nowMs - 24 * 60 * 60 * 1000;
    sessions.forEach((s) => {
      const country = s.country || 'Unknown';
      const code = s.country_code || null;
      if (!countryMap.has(country)) {
        countryMap.set(country, {
          country,
          code,
          count: 0,
          visits: 0,
          visitors: new Set(),
          activeCount: 0,
          recentCount: 0,
          lastActivityAt: null,
          cityCounts: new Map(),
        });
      }
      const entry = countryMap.get(country);
      entry.count += 1;
      entry.visits += 1;
      if (s.visitor_id) entry.visitors.add(s.visitor_id);

      const activityIso = s.last_activity_at || s.started_at;
      const activityMs = activityIso ? new Date(activityIso).getTime() : 0;
      if (
        activityIso &&
        (!entry.lastActivityAt || activityMs > new Date(entry.lastActivityAt).getTime())
      ) {
        entry.lastActivityAt = activityIso;
      }
      if (!s.ended_at && nowMs - activityMs <= LIVE_TIMEOUT_MS) {
        entry.activeCount += 1;
      }
      if (activityMs >= recentThresholdMs) {
        entry.recentCount += 1;
      }
      const placeLabel = [s.city, s.region].filter(Boolean).join(', ');
      if (placeLabel) {
        entry.cityCounts.set(placeLabel, (entry.cityCounts.get(placeLabel) || 0) + 1);
      }
    });
    const countries = Array.from(countryMap.values())
      .map((entry) => ({
        country: entry.country,
        code: entry.code,
        count: entry.count,
        visits: entry.visits,
        uniqueVisitors: entry.visitors.size,
        activeCount: entry.activeCount,
        recentCount: entry.recentCount,
        lastActivityAt: entry.lastActivityAt,
        cities: Array.from(entry.cityCounts.entries())
          .map(([name, count]) => ({ name, count }))
          .sort((a, b) => b.count - a.count),
      }))
      .sort((a, b) => b.count - a.count);
    const cities = countBy(sessions, (s) =>
      s.city ? `${s.city}, ${s.country}` : `${s.country} (Approximate)`,
    );

    // Sections & navigation patterns
    const sections = countBy(pageViews, (v) => v.section);
    const transitions = countBy(
      pageViews.filter((v) => v.previous_section && v.previous_section !== v.section),
      (v) => `${v.previous_section} → ${v.section}`,
    );
    const referrers = countBy(sessions, (s) =>
      s.utm_source
        ? `${s.utm_source} (UTM)`
        : s.referrer_domain || 'Direct / None',
    );

    return {
      totalVisits,
      uniqueVisitors,
      returningVisits,
      activeSessions,
      avgDuration,
      countriesCount: countrySet.size,
      series,
      devices,
      browsers,
      osList,
      screens,
      models,
      countries,
      cities,
      sections,
      transitions,
      referrers,
    };
  }, [pageViews, range, sessions]);

  const filteredSessions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sessions.filter((s) => {
      if (deviceFilter !== 'ALL' && s.device_type !== deviceFilter) return false;
      if (countryFilter !== 'ALL' && s.country !== countryFilter) return false;
      if (!q) return true;
      const hay = [
        s.visitor_id,
        s.browser_name,
        s.os_name,
        s.country,
        s.city,
        s.region,
        s.referrer_domain,
        ...(s.pages_visited || []),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [countryFilter, deviceFilter, searchQuery, sessions]);

  const handleSaveSettings = async (nextSettings) => {
    if (!supabase) return;
    setBusyAction(true);
    setNotice('');
    setError('');
    try {
      const { error: updErr } = await supabase
        .from('analytics_settings')
        .update({
          retention_days: nextSettings.retention_days,
          tracking_enabled: nextSettings.tracking_enabled,
          updated_at: new Date().toISOString(),
        })
        .eq('id', 1);
      if (updErr) throw updErr;
      setSettings(nextSettings);
      setNotice('Analytics settings saved.');
    } catch (err) {
      setError(err?.message || 'Failed to save settings.');
    } finally {
      setBusyAction(false);
    }
  };

  const handlePurgeExpired = async () => {
    if (!supabase) return;
    setBusyAction(true);
    setNotice('');
    setError('');
    try {
      const cutoff = new Date(
        Date.now() - settings.retention_days * 86400000,
      ).toISOString();
      const { error: delErr } = await supabase
        .from('analytics_sessions')
        .delete()
        .lt('started_at', cutoff);
      if (delErr) throw delErr;
      await supabase
        .from('analytics_visitors')
        .delete()
        .lt('last_seen_at', cutoff);
      setNotice(`Purged records older than ${settings.retention_days} days.`);
      await loadAnalytics();
    } catch (err) {
      setError(err?.message || 'Failed to purge expired records.');
    } finally {
      setBusyAction(false);
    }
  };

  const handlePurgeAll = async () => {
    if (!supabase) return;
    setBusyAction(true);
    setNotice('');
    setError('');
    try {
      const { error: delSessErr } = await supabase
        .from('analytics_sessions')
        .delete()
        .neq('session_id', '');
      if (delSessErr) throw delSessErr;
      const { error: delVisErr } = await supabase
        .from('analytics_visitors')
        .delete()
        .neq('visitor_id', '');
      if (delVisErr) throw delVisErr;
      setConfirmPurgeAll(false);
      setNotice('All stored analytics records have been deleted.');
      await loadAnalytics();
    } catch (err) {
      setError(err?.message || 'Failed to delete analytics records.');
    } finally {
      setBusyAction(false);
    }
  };

  const maxBarVal = Math.max(
    1,
    ...metrics.series.map((d) => Math.max(d.visits, d.unique)),
  );

  return (
    <div className="admin-layout">
      <aside
        className={
          mobileMenuOpen ? 'admin-sidebar admin-sidebar--open' : 'admin-sidebar'
        }
      >
        <div>
          <div className="admin-brand-row">
            <div className="admin-brand">
              <span className="admin-brand-dot" aria-hidden="true" />
              <span>JUAN. ADMIN</span>
            </div>
            {mobileMenuOpen ? (
              <button
                type="button"
                className="admin-btn admin-btn--sm"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close sidebar"
              >
                <X size={14} />
              </button>
            ) : null}
          </div>

          <nav className="admin-nav-list" aria-label="Admin sections">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={
                    active
                      ? 'admin-nav-btn admin-nav-btn--active'
                      : 'admin-nav-btn'
                  }
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                >
                  <Icon size={16} aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="admin-sidebar-footer">
          <span className="admin-user-pill" title={user.email}>
            {user.email}
          </span>
          <button
            type="button"
            className="admin-btn admin-btn--sm"
            onClick={onBackToPortfolio}
          >
            <ArrowLeft size={14} />
            <span>View Portfolio</span>
          </button>
          <button
            type="button"
            className="admin-btn admin-btn--sm admin-btn--danger"
            onClick={onLogout}
          >
            <LogOut size={14} />
            <span>Log Out</span>
          </button>
        </div>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <button
              type="button"
              className="admin-btn admin-btn--sm admin-mobile-menu-btn"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu size={16} />
            </button>
            <div>
              <p className="admin-eyebrow">Portfolio Visitor Analytics</p>
              <h1 className="admin-topbar-title">
                {NAV_ITEMS.find((n) => n.id === activeTab)?.label}
              </h1>
            </div>
          </div>

          <div className="admin-toolbar">
            <div className="admin-range-group" role="group" aria-label="Date range">
              {DATE_RANGES.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  className={
                    range === r.id
                      ? 'admin-range-btn admin-range-btn--active'
                      : 'admin-range-btn'
                  }
                  onClick={() => setRange(r.id)}
                >
                  {r.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              className="admin-btn admin-btn--sm"
              onClick={loadAnalytics}
              disabled={loading}
              aria-label="Refresh analytics"
            >
              <RefreshCw size={14} className={loading ? 'icon-spin' : ''} />
              <span>Refresh</span>
            </button>

            <button
              type="button"
              className="admin-btn admin-btn--sm"
              onClick={onToggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            >
              {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
            </button>
          </div>
        </header>

        {error ? (
          <div className="admin-alert admin-alert--error" style={{ marginBottom: '1rem' }}>
            {error}
          </div>
        ) : null}

        {notice ? (
          <div className="admin-alert admin-alert--info" style={{ marginBottom: '1rem' }}>
            {notice}
          </div>
        ) : null}

        {activeTab === 'overview' ? (
          <>
            <div className="admin-kpi-grid">
              <div className="admin-kpi-card">
                <div className="admin-kpi-head">
                  <span>Total Visits</span>
                  <Activity size={13} />
                </div>
                <div className="admin-kpi-value">{metrics.totalVisits}</div>
                <span className="admin-kpi-sub">Sessions recorded</span>
              </div>

              <div className="admin-kpi-card">
                <div className="admin-kpi-head">
                  <span>Unique Visitors</span>
                  <Users size={13} />
                </div>
                <div className="admin-kpi-value">{metrics.uniqueVisitors}</div>
                <span className="admin-kpi-sub">Distinct anon IDs</span>
              </div>

              <div className="admin-kpi-card">
                <div className="admin-kpi-head">
                  <span>Returning</span>
                  <Users size={13} />
                </div>
                <div className="admin-kpi-value">{metrics.returningVisits}</div>
                <span className="admin-kpi-sub">Repeat sessions</span>
              </div>

              <div className="admin-kpi-card">
                <div className="admin-kpi-head">
                  <span>Active Now</span>
                  <span className="admin-live-dot" />
                </div>
                <div className="admin-kpi-value">{metrics.activeSessions.length}</div>
                <span className="admin-kpi-sub">Last 5 min</span>
              </div>

              <div className="admin-kpi-card">
                <div className="admin-kpi-head">
                  <span>Avg. Duration</span>
                  <Clock size={13} />
                </div>
                <div className="admin-kpi-value">
                  {formatDuration(metrics.avgDuration)}
                </div>
                <span className="admin-kpi-sub">Per session</span>
              </div>

              <div className="admin-kpi-card">
                <div className="admin-kpi-head">
                  <span>Countries</span>
                  <Globe size={13} />
                </div>
                <div className="admin-kpi-value">{metrics.countriesCount}</div>
                <span className="admin-kpi-sub">Approximate geo</span>
              </div>
            </div>

            <div className="admin-grid-2">
              <section className="admin-panel">
                <div className="admin-panel-head">
                  <div>
                    <h2 className="admin-panel-title">Visits Over Time</h2>
                    <p className="admin-panel-sub">
                      Total sessions vs unique anonymous visitors
                    </p>
                  </div>
                  <div className="admin-legend">
                    <span>
                      <span
                        className="admin-legend-swatch"
                        style={{ backgroundColor: 'var(--adm-accent)' }}
                      />
                      Visits
                    </span>
                    <span>
                      <span
                        className="admin-legend-swatch"
                        style={{ backgroundColor: 'var(--adm-border-strong)' }}
                      />
                      Unique
                    </span>
                  </div>
                </div>

                {metrics.series.length ? (
                  <div className="admin-chart-bars" role="img" aria-label="Visits over time chart">
                    {metrics.series.map((d) => (
                      <div
                        key={d.label}
                        className="admin-chart-col"
                        title={`${d.label}: ${d.visits} visits, ${d.unique} unique`}
                      >
                        <div className="admin-chart-pair">
                          <div
                            className="admin-bar admin-bar--visits"
                            style={{
                              height: `${Math.max(4, Math.round((d.visits / maxBarVal) * 142))}px`,
                            }}
                          />
                          <div
                            className="admin-bar admin-bar--unique"
                            style={{
                              height: `${Math.max(4, Math.round((d.unique / maxBarVal) * 142))}px`,
                            }}
                          />
                        </div>
                        <span className="admin-chart-label">{d.label}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="admin-panel-sub">
                    No visit history recorded for this date range yet.
                  </p>
                )}
              </section>

              <section className="admin-panel">
                <div className="admin-panel-head">
                  <div>
                    <h2 className="admin-panel-title">
                      <span className="admin-live-dot" />
                      Live Visitors ({metrics.activeSessions.length})
                    </h2>
                    <p className="admin-panel-sub">
                      Active within the last 5 minutes (5m session timeout)
                    </p>
                  </div>
                </div>

                {metrics.activeSessions.length ? (
                  <div className="admin-table-wrap">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Visitor</th>
                          <th>Device</th>
                          <th>Location (Approx)</th>
                          <th>Section</th>
                          <th>Last Activity</th>
                        </tr>
                      </thead>
                      <tbody>
                        {metrics.activeSessions.map((s) => (
                          <tr key={s.session_id}>
                            <td style={{ fontFamily: 'var(--font-mono)' }}>
                              {s.visitor_id.slice(0, 10)}
                            </td>
                            <td>{s.device_type}</td>
                            <td>
                              {s.city ? `${s.city}, ${s.country}` : s.country}
                            </td>
                            <td>
                              <span className="admin-chip admin-chip--accent">
                                {s.current_section}
                              </span>
                            </td>
                            <td>{formatDateTime(s.last_activity_at)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="admin-panel-sub">
                    No active visitors right now. Sessions expire automatically after 5 minutes of inactivity.
                  </p>
                )}
              </section>
            </div>

            <div className="admin-grid-3">
              <section className="admin-panel">
                <div className="admin-panel-head">
                  <h2 className="admin-panel-title">Top Sections</h2>
                </div>
                <MeterList
                  rows={metrics.sections.slice(0, 6)}
                  total={pageViews.length}
                />
              </section>

              <section className="admin-panel">
                <div className="admin-panel-head">
                  <h2 className="admin-panel-title">Device Categories</h2>
                </div>
                <MeterList rows={metrics.devices} total={metrics.totalVisits} />
              </section>

              <section className="admin-panel">
                <div className="admin-panel-head">
                  <h2 className="admin-panel-title">Top Countries</h2>
                </div>
                <MeterList
                  rows={metrics.countries
                    .slice(0, 6)
                    .map((c) => ({ label: c.country, count: c.count }))}
                  total={metrics.totalVisits}
                />
              </section>
            </div>
          </>
        ) : null}

        {activeTab === 'visitors' ? (
          <section className="admin-panel">
            <div className="admin-panel-head">
              <div>
                <h2 className="admin-panel-title">Visitor Activity Log</h2>
                <p className="admin-panel-sub">
                  Click any anonymous session row to inspect pages visited and session details.
                </p>
              </div>
              <span className="admin-chip">
                {filteredSessions.length} session{filteredSessions.length === 1 ? '' : 's'}
              </span>
            </div>

            <div className="admin-filters-bar">
              <input
                type="search"
                className="admin-input"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search visitor ID, browser, OS, city, country, referrer..."
                aria-label="Search visitor records"
              />

              <select
                className="admin-select"
                value={deviceFilter}
                onChange={(e) => setDeviceFilter(e.target.value)}
                aria-label="Filter by device"
              >
                <option value="ALL">All Devices</option>
                <option value="Desktop">Desktop</option>
                <option value="Mobile">Mobile</option>
                <option value="Tablet">Tablet</option>
              </select>

              <select
                className="admin-select"
                value={countryFilter}
                onChange={(e) => setCountryFilter(e.target.value)}
                aria-label="Filter by country"
              >
                <option value="ALL">All Countries</option>
                {metrics.countries.map((c) => (
                  <option key={c.country} value={c.country}>
                    {c.country} ({c.count})
                  </option>
                ))}
              </select>
            </div>

            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Visitor ID</th>
                    <th>Date & Time</th>
                    <th>Device</th>
                    <th>Browser / OS</th>
                    <th>Location (Approx)</th>
                    <th>Referrer</th>
                    <th>Pages</th>
                    <th>Duration</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSessions.length ? (
                    filteredSessions.map((s) => (
                      <tr
                        key={s.session_id}
                        className="admin-table-row-btn"
                        onClick={() => setSelectedSession(s)}
                      >
                        <td style={{ fontFamily: 'var(--font-mono)' }}>
                          {s.visitor_id.slice(0, 12)}
                          {s.is_returning ? (
                            <span
                              className="admin-chip admin-chip--accent"
                              style={{ marginLeft: '0.4rem' }}
                            >
                              Return
                            </span>
                          ) : null}
                        </td>
                        <td>{formatDateTime(s.started_at)}</td>
                        <td>{s.device_type}</td>
                        <td>
                          {s.browser_name}
                          {s.browser_version ? ` ${s.browser_version}` : ''} ·{' '}
                          {s.os_name}
                        </td>
                        <td>
                          {s.city
                            ? `${s.city}, ${s.country}`
                            : s.country !== 'Unknown'
                              ? `${s.country} (Approx)`
                              : 'Unavailable'}
                        </td>
                        <td>{s.referrer_domain || s.utm_source || 'Direct'}</td>
                        <td>{(s.pages_visited || []).length}</td>
                        <td>{formatDuration(s.duration_seconds)}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={8} style={{ color: 'var(--adm-muted)' }}>
                        No visitor sessions match your current filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        ) : null}

        {activeTab === 'devices' ? (
          <div className="admin-grid-2">
            <section className="admin-panel">
              <div className="admin-panel-head">
                <h2 className="admin-panel-title">Device Categories</h2>
              </div>
              <MeterList rows={metrics.devices} total={metrics.totalVisits} />
            </section>

            <section className="admin-panel">
              <div className="admin-panel-head">
                <h2 className="admin-panel-title">Browsers</h2>
              </div>
              <MeterList
                rows={metrics.browsers.slice(0, 10)}
                total={metrics.totalVisits}
              />
            </section>

            <section className="admin-panel">
              <div className="admin-panel-head">
                <h2 className="admin-panel-title">Operating Systems</h2>
              </div>
              <MeterList
                rows={metrics.osList.slice(0, 10)}
                total={metrics.totalVisits}
              />
            </section>

            <section className="admin-panel">
              <div className="admin-panel-head">
                <h2 className="admin-panel-title">Screens & Common Devices</h2>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                <div>
                  <p className="admin-eyebrow" style={{ marginBottom: '0.5rem' }}>
                    Screen Dimensions
                  </p>
                  <MeterList
                    rows={metrics.screens.slice(0, 6)}
                    total={metrics.totalVisits}
                  />
                </div>
                <div>
                  <p className="admin-eyebrow" style={{ marginBottom: '0.5rem' }}>
                    Detected Devices
                  </p>
                  <MeterList
                    rows={metrics.models.slice(0, 6)}
                    total={metrics.totalVisits}
                    emptyText="No explicit device models reported in User-Agent strings."
                  />
                </div>
              </div>
            </section>
          </div>
        ) : null}

        {activeTab === 'locations' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <section className="admin-panel">
              <WorldVisitorMap
                locations={metrics.countries}
                loading={loading}
                error={error}
              />
            </section>

            <div className="admin-grid-2">
              <section className="admin-panel">
                <div className="admin-panel-head">
                  <h2 className="admin-panel-title">Country Distribution</h2>
                </div>
                <MeterList
                  rows={metrics.countries.map((c) => ({
                    label: c.country,
                    count: c.count,
                  }))}
                  total={metrics.totalVisits}
                />
              </section>

              <section className="admin-panel">
                <div className="admin-panel-head">
                  <h2 className="admin-panel-title">Approximate Cities / Regions</h2>
                </div>
                <MeterList
                  rows={metrics.cities.slice(0, 12)}
                  total={metrics.totalVisits}
                />
              </section>
            </div>
          </div>
        ) : null}

        {activeTab === 'pages' ? (
          <div className="admin-grid-2">
            <section className="admin-panel">
              <div className="admin-panel-head">
                <div>
                  <h2 className="admin-panel-title">Most Viewed Sections</h2>
                  <p className="admin-panel-sub">
                    Total section views recorded: {pageViews.length}
                  </p>
                </div>
              </div>
              <MeterList rows={metrics.sections} total={pageViews.length} />
            </section>

            <section className="admin-panel">
              <div className="admin-panel-head">
                <h2 className="admin-panel-title">Navigation Patterns</h2>
              </div>
              <MeterList
                rows={metrics.transitions.slice(0, 10)}
                total={Math.max(
                  1,
                  metrics.transitions.reduce((acc, r) => acc + r.count, 0),
                )}
                emptyText="No multi-section transitions recorded yet."
              />
            </section>

            <section className="admin-panel" style={{ gridColumn: '1 / -1' }}>
              <div className="admin-panel-head">
                <h2 className="admin-panel-title">Referral Sources</h2>
              </div>
              <MeterList
                rows={metrics.referrers.slice(0, 10)}
                total={metrics.totalVisits}
              />
            </section>
          </div>
        ) : null}

        {activeTab === 'settings' ? (
          <div className="admin-grid-2">
            <section className="admin-panel">
              <div className="admin-panel-head">
                <div>
                  <h2 className="admin-panel-title">Privacy & Retention Policy</h2>
                  <p className="admin-panel-sub">
                    Aligned with data minimization and RA 10173 (Philippine Data Privacy Act).
                  </p>
                </div>
                <ShieldCheck size={18} color="var(--adm-accent)" />
              </div>

              <div className="admin-form">
                <label className="admin-field">
                  <span className="admin-label">Retention Period (Days)</span>
                  <select
                    className="admin-select"
                    value={settings.retention_days}
                    onChange={(e) =>
                      handleSaveSettings({
                        ...settings,
                        retention_days: Number(e.target.value),
                      })
                    }
                    disabled={busyAction}
                  >
                    <option value={30}>30 Days</option>
                    <option value={60}>60 Days</option>
                    <option value={90}>90 Days (Recommended)</option>
                    <option value={180}>180 Days</option>
                    <option value={365}>365 Days</option>
                  </select>
                </label>

                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.65rem',
                    fontSize: '0.86rem',
                    cursor: 'pointer',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={settings.tracking_enabled}
                    onChange={(e) =>
                      handleSaveSettings({
                        ...settings,
                        tracking_enabled: e.target.checked,
                      })
                    }
                    disabled={busyAction}
                  />
                  <span>Enable public portfolio visitor analytics ingestion</span>
                </label>
              </div>
            </section>

            <section className="admin-panel">
              <div className="admin-panel-head">
                <div>
                  <h2 className="admin-panel-title">Data Management</h2>
                  <p className="admin-panel-sub">
                    Permanently remove expired or all stored analytics records.
                  </p>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <button
                  type="button"
                  className="admin-btn"
                  onClick={handlePurgeExpired}
                  disabled={busyAction}
                >
                  <Trash2 size={14} />
                  <span>Purge Records Older Than {settings.retention_days} Days</span>
                </button>

                {!confirmPurgeAll ? (
                  <button
                    type="button"
                    className="admin-btn admin-btn--danger"
                    onClick={() => setConfirmPurgeAll(true)}
                    disabled={busyAction}
                  >
                    <Trash2 size={14} />
                    <span>Delete All Stored Analytics Data</span>
                  </button>
                ) : (
                  <div className="admin-alert admin-alert--error">
                    <p style={{ marginBottom: '0.65rem' }}>
                      Confirm permanent deletion of all visitor sessions and page views?
                    </p>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button
                        type="button"
                        className="admin-btn admin-btn--sm admin-btn--danger"
                        onClick={handlePurgeAll}
                        disabled={busyAction}
                      >
                        Yes, Delete All
                      </button>
                      <button
                        type="button"
                        className="admin-btn admin-btn--sm"
                        onClick={() => setConfirmPurgeAll(false)}
                        disabled={busyAction}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </section>
          </div>
        ) : null}
      </main>

      {selectedSession ? (
        <div
          className="admin-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Visitor session details"
          onClick={() => setSelectedSession(null)}
        >
          <div className="admin-modal" onClick={(e) => e.stopPropagation()}>
            <div className="admin-brand-row">
              <div>
                <p className="admin-eyebrow">Anonymous Session</p>
                <h2 className="admin-panel-title" style={{ fontFamily: 'var(--font-mono)' }}>
                  {selectedSession.visitor_id}
                </h2>
              </div>
              <button
                type="button"
                className="admin-btn admin-btn--sm"
                onClick={() => setSelectedSession(null)}
                aria-label="Close session details"
              >
                <X size={14} />
              </button>
            </div>

            <div className="admin-kv-grid">
              <div className="admin-kv">
                <p className="admin-eyebrow">Started</p>
                <p>{formatDateTime(selectedSession.started_at)}</p>
              </div>
              <div className="admin-kv">
                <p className="admin-eyebrow">Duration</p>
                <p>{formatDuration(selectedSession.duration_seconds)}</p>
              </div>
              <div className="admin-kv">
                <p className="admin-eyebrow">Device & Screen</p>
                <p>
                  {selectedSession.device_type}
                  {selectedSession.screen_width
                    ? ` (${selectedSession.screen_width}×${selectedSession.screen_height})`
                    : ''}
                </p>
              </div>
              <div className="admin-kv">
                <p className="admin-eyebrow">Browser & OS</p>
                <p>
                  {selectedSession.browser_name} {selectedSession.browser_version || ''} ·{' '}
                  {selectedSession.os_name} {selectedSession.os_version || ''}
                </p>
              </div>
              <div className="admin-kv">
                <p className="admin-eyebrow">Approx. Location</p>
                <p>
                  {[selectedSession.city, selectedSession.region, selectedSession.country]
                    .filter(Boolean)
                    .join(', ') || 'Unavailable'}
                </p>
              </div>
              <div className="admin-kv">
                <p className="admin-eyebrow">Referrer</p>
                <p>
                  {selectedSession.referrer_domain ||
                    selectedSession.utm_source ||
                    'Direct'}
                </p>
              </div>
            </div>

            <div>
              <p className="admin-eyebrow" style={{ marginBottom: '0.5rem' }}>
                Sections Visited ({(selectedSession.pages_visited || []).length})
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                {(selectedSession.pages_visited || []).map((sec, idx) => (
                  <span key={`${sec}-${idx}`} className="admin-chip admin-chip--accent">
                    {idx + 1}. {sec}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
